import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../core/theme/app_theme.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final asyncProfile = ref.watch(profileProvider);
    if (user == null) return const Center(child: CircularProgressIndicator());

    return asyncProfile.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => ErrorState(error: error, retry: () => ref.invalidate(profileProvider)),
      data: (profile) => ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Profile',
              style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900),
            ),
            IconButton(
              onPressed: () => context.push('/settings'),
              icon: const Icon(Icons.settings_outlined),
            ),
          ],
        ),
        const SizedBox(height: 20),
        Center(
          child: AppAvatar(
            name: user.fullName,
            imageUrl: profile.avatarUrl ?? user.avatarUrl,
            radius: 54,
          ),
        ),
        const SizedBox(height: 14),
        Text(
          user.fullName,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 5),
        Text(
          '@${user.username ?? 'student'}',
          textAlign: TextAlign.center,
          style: const TextStyle(color: AppColors.muted),
        ),
        const SizedBox(height: 10),
        Center(
          child: Pill(
            '${profile.course} ${profile.branch} • Year ${profile.year ?? '-'}',
          ),
        ),
        const SizedBox(height: 24),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'About',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                Text(
                  profile.bio ?? 'CampusOne student',
                  style: const TextStyle(height: 1.5),
                ),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: profile.skills.map((item) => Pill(item)).toList(),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _ProfileMenu(
          title: 'Edit Profile',
          icon: Icons.edit_outlined,
          onTap: () => context.push('/edit-profile'),
        ),
        _ProfileMenu(
          title: 'My Listings',
          icon: Icons.inventory_2_outlined,
          onTap: () => context.push('/my-listings'),
        ),
        _ProfileMenu(
          title: 'Saved Items',
          icon: Icons.bookmark_outline,
          onTap: () => context.push('/saved'),
        ),
        _ProfileMenu(
          title: 'Notifications',
          icon: Icons.notifications_none,
          onTap: () => context.push('/notifications'),
        ),
      ],
      ),
    );
  }
}

class _ProfileMenu extends StatelessWidget {
  final String title;
  final IconData icon;
  final VoidCallback onTap;

  const _ProfileMenu({
    required this.title,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Card(
        child: ListTile(
          onTap: onTap,
          leading: Icon(icon, color: AppColors.purple),
          title: Text(
            title,
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
          trailing: const Icon(Icons.chevron_right),
        ),
      ),
    );
  }
}

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final collegeController = TextEditingController();
  final courseController = TextEditingController();
  final branchController = TextEditingController();
  final bioController = TextEditingController();
  bool loaded = false;

  @override
  void dispose() {
    collegeController.dispose();
    courseController.dispose();
    branchController.dispose();
    bioController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(profileProvider).valueOrNull;
    if (profile != null && !loaded) {
      collegeController.text = profile.collegeName;
      courseController.text = profile.course;
      branchController.text = profile.branch;
      bioController.text = profile.bio ?? '';
      loaded = true;
    }

    final userName = ref.watch(authControllerProvider).user?.fullName ?? 'Student';

    return Scaffold(
      appBar: AppBar(title: const Text('Edit Profile')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Center(
            child: Stack(
              children: [
                AppAvatar(
                  name: userName,
                  imageUrl: profile?.avatarUrl,
                  radius: 52,
                ),
                Positioned(
                  right: 0,
                  bottom: 0,
                  child: IconButton.filled(
                    onPressed: _pickAvatar,
                    icon: const Icon(Icons.camera_alt, size: 18),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          TextField(
            controller: collegeController,
            decoration: const InputDecoration(labelText: 'College'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: courseController,
            decoration: const InputDecoration(labelText: 'Course'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: branchController,
            decoration: const InputDecoration(labelText: 'Branch'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: bioController,
            maxLines: 4,
            decoration: const InputDecoration(labelText: 'Bio'),
          ),
          const SizedBox(height: 20),
          SizedBox(
            height: 52,
            child: FilledButton(
              onPressed: _save,
              child: const Text('Save Changes'),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _pickAvatar() async {
    final picked = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
    );
    if (picked == null) return;
    try {
      await ref.read(profileRepositoryProvider).uploadAvatar(File(picked.path));
      ref.invalidate(profileProvider);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$error')),
      );
    }
  }

  Future<void> _save() async {
    try {
      await ref.read(profileRepositoryProvider).update({
        'collegeName': collegeController.text.trim(),
        'course': courseController.text.trim(),
        'branch': branchController.text.trim(),
        'bio': bioController.text.trim(),
      });
      ref.invalidate(profileProvider);
      if (mounted) context.pop();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$error')),
      );
    }
  }
}

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const _SettingSection('Account'),
          _ProfileMenu(
            title: 'Edit profile',
            icon: Icons.person_outline,
            onTap: () => context.push('/edit-profile'),
          ),
          _ProfileMenu(
            title: 'Privacy & security',
            icon: Icons.shield_outlined,
            onTap: () {},
          ),
          const SizedBox(height: 10),
          const _SettingSection('Preferences'),
          SwitchListTile(
            value: true,
            onChanged: (_) {},
            title: const Text('Push notifications'),
            secondary: const Icon(Icons.notifications_outlined),
          ),
          SwitchListTile(
            value: false,
            onChanged: (_) {},
            title: const Text('Dark mode'),
            secondary: const Icon(Icons.dark_mode_outlined),
          ),
          const SizedBox(height: 10),
          const _SettingSection('Support'),
          _ProfileMenu(
            title: 'Help & support',
            icon: Icons.help_outline,
            onTap: () {},
          ),
          _ProfileMenu(
            title: 'About CampusOne',
            icon: Icons.info_outline,
            onTap: () {},
          ),
          const SizedBox(height: 20),
          OutlinedButton.icon(
            onPressed: () async {
              await ref.read(authControllerProvider.notifier).logout();
              if (context.mounted) context.go('/login');
            },
            icon: const Icon(Icons.logout, color: AppColors.danger),
            label: const Text(
              'Log out',
              style: TextStyle(color: AppColors.danger),
            ),
          ),
        ],
      ),
    );
  }
}

class _SettingSection extends StatelessWidget {
  final String title;
  const _SettingSection(this.title);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Text(
        title,
        style: const TextStyle(
          color: AppColors.muted,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class MyListingsScreen extends ConsumerWidget {
  const MyListingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('My Listings')),
      body: ref.watch(marketplaceProvider).when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, _) => ErrorState(error: error),
            data: (items) => ListView.separated(
              padding: const EdgeInsets.all(20),
              itemCount: items.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final item = items[index];
                return Card(
                  child: ListTile(
                    leading: const Thumbnail(
                      icon: Icons.shopping_bag_outlined,
                      size: 62,
                    ),
                    title: Text(
                      item.title,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text(
                      '₹${item.price.toStringAsFixed(0)} • ${item.status}',
                    ),
                    trailing: const Icon(Icons.more_vert),
                  ),
                );
              },
            ),
          ),
    );
  }
}
