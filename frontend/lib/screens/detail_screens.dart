import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../core/theme/app_theme.dart';
import '../data/models/models.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class LostFoundDetailScreen extends ConsumerWidget {
  final String id;
  const LostFoundDetailScreen({super.key, required this.id});

  @override
  Widget build(BuildContext context, WidgetRef ref) => FutureBuilder<LostFoundItem>(
        future: ref.read(lostFoundRepositoryProvider).one(id),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Scaffold(body: Center(child: CircularProgressIndicator()));
          }
          if (snapshot.hasError) {
            return Scaffold(appBar: AppBar(), body: ErrorState(error: snapshot.error!));
          }
          final item = snapshot.data!;
          return Scaffold(
            appBar: AppBar(title: Text(item.type.replaceAll('_', ' '))),
            body: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Thumbnail(imageUrl: item.imageUrl, icon: Icons.search, size: 300),
                const SizedBox(height: 20),
                Text(item.title, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
                const SizedBox(height: 8),
                Text(item.locationName, style: const TextStyle(color: AppColors.muted)),
                const SizedBox(height: 20),
                Text(item.description, style: const TextStyle(height: 1.5)),
              ],
            ),
          );
        },
      );
}

class EventDetailScreen extends ConsumerWidget {
  final String id;
  const EventDetailScreen({super.key, required this.id});

  @override
  Widget build(BuildContext context, WidgetRef ref) => FutureBuilder<CampusEvent>(
        future: ref.read(eventsRepositoryProvider).one(id),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Scaffold(body: Center(child: CircularProgressIndicator()));
          }
          if (snapshot.hasError) {
            return Scaffold(appBar: AppBar(), body: ErrorState(error: snapshot.error!));
          }
          final event = snapshot.data!;
          return Scaffold(
            appBar: AppBar(),
            body: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Thumbnail(imageUrl: event.imageUrl, icon: Icons.event, size: 300),
                const SizedBox(height: 20),
                Text(event.title, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
                const SizedBox(height: 8),
                Text('${DateFormat('EEE, d MMM • h:mm a').format(event.startAt)} · ${event.venue}', style: const TextStyle(color: AppColors.muted)),
                const SizedBox(height: 20),
                Text(event.description, style: const TextStyle(height: 1.5)),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: event.registered ? null : () => _register(context, ref, event.id),
                  child: Text(event.registered ? 'Registered' : 'Register'),
                ),
              ],
            ),
          );
        },
      );

  Future<void> _register(BuildContext context, WidgetRef ref, String eventId) async {
    try {
      await ref.read(eventsRepositoryProvider).register(eventId);
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Registered successfully.')));
    } catch (error) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.toString())));
    }
  }
}
