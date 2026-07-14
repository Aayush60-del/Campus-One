import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';
import '../widgets/common_widgets.dart';

class NotesScreen extends StatelessWidget {
  const NotesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final notes = [
      ('Data Structures Notes', 'CSE • Semester 3', '42 pages'),
      ('Operating Systems Unit 1-5', 'CSE • Semester 4', '67 pages'),
      ('Computer Networks Quick Revision', 'CSE • Semester 5', '24 pages'),
    ];
    return _ResourceList(
      title: 'Notes Sharing',
      subtitle: 'Student-contributed study resources',
      icon: Icons.note_alt_outlined,
      items: notes,
    );
  }
}

class PyqScreen extends StatelessWidget {
  const PyqScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final papers = [
      ('Data Structures - 2025', 'CSE • Semester 3', 'End Semester'),
      ('Operating Systems - 2024', 'CSE • Semester 4', 'End Semester'),
      ('DBMS - 2025', 'CSE • Semester 4', 'Mid Semester'),
    ];
    return _ResourceList(
      title: 'Previous Year Papers',
      subtitle: 'Practice with real university papers',
      icon: Icons.history_edu_outlined,
      items: papers,
    );
  }
}

class _ResourceList extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;
  final List<(String, String, String)> items;

  const _ResourceList({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.items,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            subtitle,
            style: const TextStyle(color: AppColors.muted),
          ),
          const SizedBox(height: 16),
          const SearchField(hint: 'Search resources...'),
          const SizedBox(height: 18),
          ...items.map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Card(
                child: ListTile(
                  contentPadding: const EdgeInsets.all(15),
                  leading: CircleAvatar(
                    backgroundColor: AppColors.lavender,
                    child: Icon(icon, color: AppColors.purple),
                  ),
                  title: Text(
                    item.$1,
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  subtitle: Padding(
                    padding: const EdgeInsets.only(top: 5),
                    child: Text('${item.$2} • ${item.$3}'),
                  ),
                  trailing: IconButton(
                    onPressed: () {},
                    icon: const Icon(Icons.download_outlined),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class ClubsScreen extends StatelessWidget {
  const ClubsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final clubs = [
      (
        'CodeChef Campus Chapter',
        'Competitive programming and coding culture',
        Icons.code_rounded,
      ),
      (
        'AI & Robotics Club',
        'Build intelligent systems and robots',
        Icons.smart_toy_outlined,
      ),
      (
        'Photography Club',
        'Capture campus stories and events',
        Icons.camera_alt_outlined,
      ),
      (
        'Music Society',
        'Jam, perform and create together',
        Icons.music_note_rounded,
      ),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Clubs & Societies')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const SearchField(hint: 'Search clubs...'),
          const SizedBox(height: 18),
          ...clubs.map(
            (club) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 28,
                        backgroundColor: AppColors.lavender,
                        child: Icon(club.$3, color: AppColors.purple),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              club.$1,
                              style: const TextStyle(
                                fontWeight: FontWeight.w900,
                                fontSize: 16,
                              ),
                            ),
                            const SizedBox(height: 5),
                            Text(
                              club.$2,
                              style: const TextStyle(color: AppColors.muted),
                            ),
                          ],
                        ),
                      ),
                      FilledButton.tonal(
                        onPressed: () {},
                        child: const Text('View'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class CampusMapScreen extends StatelessWidget {
  const CampusMapScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final places = [
      ('Main Library', 'Academic Zone', Icons.local_library_outlined),
      ('Block C - Engineering', 'Academic Zone', Icons.apartment_outlined),
      ('Student Centre', 'Food & Services', Icons.storefront_outlined),
      ('Sports Complex', 'Recreation', Icons.sports_basketball_outlined),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Campus Map')),
      body: Column(
        children: [
          Container(
            height: 260,
            margin: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              gradient: const LinearGradient(
                colors: [Color(0xFFE7E0FF), Color(0xFFF7F3FF)],
              ),
            ),
            child: Stack(
              children: [
                const Center(
                  child: Icon(
                    Icons.map_rounded,
                    size: 110,
                    color: AppColors.purple,
                  ),
                ),
                ...List.generate(
                  5,
                  (index) => Positioned(
                    left: 35.0 + index * 52,
                    top: 45.0 + (index % 2) * 90,
                    child: const Icon(
                      Icons.location_on,
                      color: AppColors.purple,
                      size: 30,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 20),
            child: SearchField(hint: 'Search buildings and services...'),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
              itemCount: places.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final place = places[index];
                return Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: AppColors.lavender,
                      child: Icon(place.$3, color: AppColors.purple),
                    ),
                    title: Text(
                      place.$1,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text(place.$2),
                    trailing: const Icon(Icons.directions_outlined),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
