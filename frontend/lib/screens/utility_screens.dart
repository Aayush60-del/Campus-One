import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../core/config/app_config.dart';
import '../core/theme/app_theme.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncNotifications = ref.watch(notificationsProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          TextButton(
            onPressed: () async {
              await ref.read(notificationsRepositoryProvider).markAllRead();
              ref.invalidate(notificationsProvider);
            },
            child: const Text('Read all'),
          ),
        ],
      ),
      body: asyncNotifications.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorState(
          error: error,
          retry: () => ref.invalidate(notificationsProvider),
        ),
        data: (items) => ListView.separated(
          padding: const EdgeInsets.all(20),
          itemCount: items.length,
          separatorBuilder: (_, __) => const SizedBox(height: 10),
          itemBuilder: (context, index) {
            final notification = items[index];
            return Card(
              color: notification.read
                  ? Colors.white
                  : AppColors.lavender.withOpacity(.45),
              child: ListTile(
                onTap: () async {
                  await ref
                      .read(notificationsRepositoryProvider)
                      .markRead(notification.id);
                  ref.invalidate(notificationsProvider);
                },
                leading: CircleAvatar(
                  backgroundColor: AppColors.lavender,
                  child: Icon(
                    _icon(notification.type),
                    color: AppColors.purple,
                  ),
                ),
                title: Text(
                  notification.title,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(notification.body),
                ),
                trailing: notification.read
                    ? null
                    : const CircleAvatar(
                        radius: 4,
                        backgroundColor: AppColors.purple,
                      ),
              ),
            );
          },
        ),
      ),
    );
  }

  IconData _icon(String type) {
    if (type.contains('EVENT')) return Icons.event;
    if (type.contains('MARKET')) return Icons.shopping_bag_outlined;
    if (type.contains('CHAT')) return Icons.chat_bubble_outline;
    return Icons.notifications_none;
  }
}

class CreateHubScreen extends StatelessWidget {
  const CreateHubScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final options = [
      (
        'Marketplace Listing',
        Icons.shopping_bag_outlined,
        'Sell books, electronics or hostel essentials',
        '/create/marketplace',
      ),
      (
        'Lost or Found Post',
        Icons.search_rounded,
        'Report an item or help someone find it',
        '/create/lost-found',
      ),
      (
        'Campus Event',
        Icons.event_outlined,
        'Create and publish a campus event',
        '/create/event',
      ),
    ];

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text(
          'Create',
          style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 7),
        const Text(
          'What would you like to add to CampusOne?',
          style: TextStyle(color: AppColors.muted),
        ),
        const SizedBox(height: 24),
        ...options.map(
          (option) => Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Card(
              child: ListTile(
                onTap: () => context.push(option.$4),
                contentPadding: const EdgeInsets.all(18),
                leading: CircleAvatar(
                  radius: 26,
                  backgroundColor: AppColors.lavender,
                  child: Icon(option.$2, color: AppColors.purple),
                ),
                title: Text(
                  option.$1,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 5),
                  child: Text(option.$3),
                ),
                trailing: const Icon(Icons.chevron_right),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class CreateMarketplaceScreen extends ConsumerStatefulWidget {
  const CreateMarketplaceScreen({super.key});

  @override
  ConsumerState<CreateMarketplaceScreen> createState() =>
      _CreateMarketplaceScreenState();
}

class _CreateMarketplaceScreenState
    extends ConsumerState<CreateMarketplaceScreen> {
  final titleController = TextEditingController();
  final descriptionController = TextEditingController();
  final priceController = TextEditingController();
  final locationController = TextEditingController();
  String category = 'Books';
  String condition = 'GOOD';
  bool submitting = false;
  File? image;

  @override
  Widget build(BuildContext context) {
    return _FormPage(
      title: 'New Marketplace Listing',
      children: [
        TextField(
          controller: titleController,
          decoration: const InputDecoration(labelText: 'Title'),
        ),
        TextField(
          controller: descriptionController,
          maxLines: 4,
          decoration: const InputDecoration(labelText: 'Description'),
        ),
        TextField(
          controller: priceController,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(labelText: 'Price'),
        ),
        DropdownButtonFormField<String>(
          value: category,
          items: ['Books', 'Electronics', 'Furniture', 'Fashion', 'Other']
              .map(
                (value) => DropdownMenuItem(
                  value: value,
                  child: Text(value),
                ),
              )
              .toList(),
          onChanged: (value) => setState(() => category = value ?? category),
          decoration: const InputDecoration(labelText: 'Category'),
        ),
        DropdownButtonFormField<String>(
          value: condition,
          items: ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR']
              .map(
                (value) => DropdownMenuItem(
                  value: value,
                  child: Text(value.replaceAll('_', ' ')),
                ),
              )
              .toList(),
          onChanged: (value) => setState(() => condition = value ?? condition),
          decoration: const InputDecoration(labelText: 'Condition'),
        ),
        TextField(
          controller: locationController,
          decoration: const InputDecoration(labelText: 'Location'),
        ),
        OutlinedButton.icon(onPressed: _pickImage, icon: const Icon(Icons.image_outlined), label: Text(image == null ? 'Add image' : 'Image selected')),
        FilledButton(
          onPressed: submitting ? null : _submit,
          child: submitting ? const CircularProgressIndicator(color: Colors.white) : const Text('Publish Listing'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    final price = double.tryParse(priceController.text);
    if (titleController.text.trim().isEmpty || descriptionController.text.trim().isEmpty || locationController.text.trim().isEmpty || price == null || price < 0) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Complete all fields with a valid price.'))); return;
    }
    setState(() => submitting = true);
    try {
      final mediaIds = image != null && !AppConfig.demoMode ? [await ref.read(mediaRepositoryProvider).upload(image!, folder: 'marketplace')] : <String>[];
      await ref.read(marketplaceRepositoryProvider).create({
      'title': titleController.text.trim(),
      'description': descriptionController.text.trim(),
      'category': category,
      'price': price,
      'condition': condition,
      'locationName': locationController.text.trim(),
      'isNegotiable': true,
      if (mediaIds.isNotEmpty) 'mediaIds': mediaIds,
    }); ref.invalidate(marketplaceProvider); if (mounted) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Listing published.'))); context.go('/marketplace'); }
    } catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()))); }
    finally { if (mounted) setState(() => submitting = false); }
  }
  Future<void> _pickImage() async { final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 85); if (picked != null && mounted) setState(() => image = File(picked.path)); }
}

class CreateLostFoundScreen extends ConsumerStatefulWidget {
  const CreateLostFoundScreen({super.key});

  @override
  ConsumerState<CreateLostFoundScreen> createState() =>
      _CreateLostFoundScreenState();
}

class _CreateLostFoundScreenState extends ConsumerState<CreateLostFoundScreen> {
  final titleController = TextEditingController();
  final descriptionController = TextEditingController();
  final locationController = TextEditingController();
  String type = 'LOST';
  bool submitting = false;
  File? image;

  @override
  Widget build(BuildContext context) {
    return _FormPage(
      title: 'Create Lost & Found Post',
      children: [
        DropdownButtonFormField<String>(
          value: type,
          items: ['LOST', 'FOUND']
              .map(
                (value) => DropdownMenuItem(
                  value: value,
                  child: Text(value),
                ),
              )
              .toList(),
          onChanged: (value) => setState(() => type = value ?? type),
          decoration: const InputDecoration(labelText: 'Type'),
        ),
        TextField(
          controller: titleController,
          decoration: const InputDecoration(labelText: 'Title'),
        ),
        TextField(
          controller: descriptionController,
          maxLines: 4,
          decoration: const InputDecoration(labelText: 'Description'),
        ),
        TextField(
          controller: locationController,
          decoration: const InputDecoration(labelText: 'Location'),
        ),
        OutlinedButton.icon(onPressed: _pickImage, icon: const Icon(Icons.image_outlined), label: Text(image == null ? 'Add image' : 'Image selected')),
        FilledButton(
          onPressed: submitting ? null : _submit,
          child: submitting ? const CircularProgressIndicator(color: Colors.white) : const Text('Publish Post'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    if (titleController.text.trim().isEmpty || descriptionController.text.trim().isEmpty || locationController.text.trim().isEmpty) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Complete all required fields.'))); return; }
    setState(() => submitting = true);
    try {
      final mediaIds = image != null && !AppConfig.demoMode ? [await ref.read(mediaRepositoryProvider).upload(image!, folder: 'lost-found')] : <String>[];
      await ref.read(lostFoundRepositoryProvider).create({
      'type': type,
      'title': titleController.text.trim(),
      'description': descriptionController.text.trim(),
      'category': 'Other',
      'locationName': locationController.text.trim(),
      'dateOccurred': DateTime.now().toUtc().toIso8601String(),
      if (mediaIds.isNotEmpty) 'mediaIds': mediaIds,
    }); ref.invalidate(lostFoundProvider); if (mounted) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Post published.'))); context.go('/lost-found'); }
    } catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()))); }
    finally { if (mounted) setState(() => submitting = false); }
  }
  Future<void> _pickImage() async { final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 85); if (picked != null && mounted) setState(() => image = File(picked.path)); }
}

class CreateEventScreen extends ConsumerStatefulWidget {
  const CreateEventScreen({super.key});

  @override
  ConsumerState<CreateEventScreen> createState() => _CreateEventScreenState();
}

class _CreateEventScreenState extends ConsumerState<CreateEventScreen> {
  final titleController = TextEditingController();
  final descriptionController = TextEditingController();
  final venueController = TextEditingController();
  bool submitting = false;
  File? image;

  @override
  Widget build(BuildContext context) {
    return _FormPage(
      title: 'Create Campus Event',
      children: [
        TextField(
          controller: titleController,
          decoration: const InputDecoration(labelText: 'Event title'),
        ),
        TextField(
          controller: descriptionController,
          maxLines: 4,
          decoration: const InputDecoration(labelText: 'Description'),
        ),
        TextField(
          controller: venueController,
          decoration: const InputDecoration(labelText: 'Venue'),
        ),
        OutlinedButton.icon(onPressed: _pickImage, icon: const Icon(Icons.image_outlined), label: Text(image == null ? 'Add image' : 'Image selected')),
        FilledButton(
          onPressed: submitting ? null : _submit,
          child: submitting ? const CircularProgressIndicator(color: Colors.white) : const Text('Create Event'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    if (titleController.text.trim().isEmpty || descriptionController.text.trim().isEmpty || venueController.text.trim().isEmpty) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Complete all required fields.'))); return; }
    setState(() => submitting = true);
    final start = DateTime.now().add(const Duration(days: 7));
    try {
      final mediaIds = image != null && !AppConfig.demoMode ? [await ref.read(mediaRepositoryProvider).upload(image!, folder: 'events')] : <String>[];
      await ref.read(eventsRepositoryProvider).create({
      'title': titleController.text.trim(),
      'description': descriptionController.text.trim(),
      'category': 'Campus',
      'venue': venueController.text.trim(),
      'startAt': start.toUtc().toIso8601String(),
      'endAt': start.add(const Duration(hours: 2)).toUtc().toIso8601String(),
      'visibility': 'CAMPUS_ONLY',
      'isPaid': false,
      if (mediaIds.isNotEmpty) 'mediaIds': mediaIds,
    }); ref.invalidate(eventsProvider); if (mounted) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Event draft created.'))); context.go('/events'); }
    } catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()))); }
    finally { if (mounted) setState(() => submitting = false); }
  }
  Future<void> _pickImage() async { final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 85); if (picked != null && mounted) setState(() => image = File(picked.path)); }
}

class _FormPage extends StatelessWidget {
  final String title;
  final List<Widget> children;

  const _FormPage({
    required this.title,
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: children.length,
        separatorBuilder: (_, __) => const SizedBox(height: 14),
        itemBuilder: (context, index) => children[index],
      ),
    );
  }
}
