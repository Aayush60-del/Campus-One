import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/app_theme.dart';
import '../data/models/models.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class SearchScreen extends ConsumerStatefulWidget {
  final String initialQuery;
  const SearchScreen({super.key, this.initialQuery = ''});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  late final TextEditingController controller;
  bool loading = false;
  Object? error;
  Map<String, dynamic> results = const {};
  Timer? debounce;
  CancelToken? cancelToken;
  int requestGeneration = 0;

  @override
  void initState() {
    super.initState();
    controller = TextEditingController(text: widget.initialQuery);
    if (widget.initialQuery.trim().isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _search());
    }
  }

  @override
  void dispose() {
    debounce?.cancel();
    cancelToken?.cancel();
    controller.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    final query = controller.text.trim();
    if (query.length < 2) {
      if (mounted) setState(() { results = const {}; error = null; loading = false; });
      return;
    }
    final generation = ++requestGeneration;
    cancelToken?.cancel('Superseded by a newer search');
    cancelToken = CancelToken();
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final value = await ref.read(searchRepositoryProvider).global(query, cancelToken: cancelToken);
      if (!mounted || generation != requestGeneration) return;
      setState(() => results = value);
    } catch (e) {
      if (!mounted || generation != requestGeneration || e is DioException && CancelToken.isCancel(e)) return;
      setState(() => error = e);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  void _onChanged(String _) {
    debounce?.cancel();
    debounce = Timer(const Duration(milliseconds: 400), _search);
  }

  @override
  Widget build(BuildContext context) {
    final marketplace = _list<MarketplaceListing>(
      results['marketplace'],
      MarketplaceListing.fromJson,
    );
    final lostFound = _list<LostFoundItem>(
      results['lostFound'] ?? results['lost-found'],
      LostFoundItem.fromJson,
    );
    final events = _list<CampusEvent>(
      results['events'],
      CampusEvent.fromJson,
    );

    return Scaffold(
      appBar: AppBar(title: const Text('Search CampusOne')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          TextField(
            controller: controller,
            autofocus: widget.initialQuery.isEmpty,
            onChanged: _onChanged,
            onSubmitted: (_) => _search(),
            decoration: InputDecoration(
              hintText: 'Search items, events and people...',
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: IconButton(
                onPressed: _search,
                icon: const Icon(Icons.arrow_forward_rounded),
              ),
            ),
          ),
          const SizedBox(height: 20),
          if (loading) const Center(child: CircularProgressIndicator()),
          if (error != null) ErrorState(error: error!, retry: _search),
          if (!loading && error == null && results.isEmpty)
            const EmptyState(
              icon: Icons.search_rounded,
              title: 'Search your campus',
              subtitle: 'Find marketplace listings, lost items and events.',
            ),
          if (marketplace.isNotEmpty) ...[
            const SectionTitle('Marketplace'),
            ...marketplace.take(5).map(
                  (item) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Thumbnail(
                      icon: Icons.shopping_bag_outlined,
                      size: 54,
                    ),
                    title: Text(
                      item.title,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text('₹${item.price.toStringAsFixed(0)}'),
                  ),
                ),
          ],
          if (lostFound.isNotEmpty) ...[
            const SizedBox(height: 12),
            const SectionTitle('Lost & Found'),
            ...lostFound.take(5).map(
                  (item) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Thumbnail(
                      icon: Icons.search_rounded,
                      size: 54,
                    ),
                    title: Text(
                      item.title,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text(item.locationName),
                    trailing: Pill(
                      item.type,
                      color: item.type == 'LOST'
                          ? AppColors.danger
                          : AppColors.success,
                    ),
                  ),
                ),
          ],
          if (events.isNotEmpty) ...[
            const SizedBox(height: 12),
            const SectionTitle('Events'),
            ...events.take(5).map(
                  (event) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Thumbnail(
                      icon: Icons.event_outlined,
                      size: 54,
                    ),
                    title: Text(
                      event.title,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text(event.venue),
                  ),
                ),
          ],
        ],
      ),
    );
  }

  List<T> _list<T>(
    dynamic raw,
    T Function(Map<String, dynamic>) fromJson,
  ) {
    if (raw is List<T>) return raw;
    if (raw is! List) return const [];
    return raw
        .whereType<Map>()
        .map((item) => fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }
}
