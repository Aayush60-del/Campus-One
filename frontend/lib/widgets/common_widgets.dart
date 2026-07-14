import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../core/theme/app_theme.dart';

class CampusLogo extends StatelessWidget {
  final double size; const CampusLogo({super.key, this.size = 46});
  @override Widget build(BuildContext context) => ClipRRect(borderRadius: BorderRadius.circular(size * .28), child: Image.asset('assets/images/app_icon.png', width: size, height: size, fit: BoxFit.cover));
}

class AppAvatar extends StatelessWidget {
  final String name; final String? imageUrl; final double radius;
  const AppAvatar({super.key, required this.name, this.imageUrl, this.radius = 22});
  @override Widget build(BuildContext context) {
    if (imageUrl != null && imageUrl!.isNotEmpty) return CircleAvatar(radius: radius, backgroundImage: NetworkImage(imageUrl!));
    final initials = name.trim().split(RegExp(r'\s+')).take(2).map((e) => e.isEmpty ? '' : e[0]).join().toUpperCase();
    return CircleAvatar(radius: radius, backgroundColor: AppColors.lavender, child: Text(initials, style: const TextStyle(color: AppColors.purple, fontWeight: FontWeight.w800)));
  }
}

class SectionTitle extends StatelessWidget {
  final String title; final String? action; final VoidCallback? onAction;
  const SectionTitle(this.title, {super.key, this.action, this.onAction});
  @override Widget build(BuildContext context) => Row(children: [Expanded(child: Text(title, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800))), if (action != null) TextButton(onPressed: onAction, child: Text(action!))]);
}

class SearchField extends StatelessWidget {
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final String hint;
  const SearchField({super.key, this.onChanged, this.onSubmitted, this.hint = 'Search for items, events, people...'});
  @override Widget build(BuildContext context) => TextField(onChanged: onChanged, onSubmitted: onSubmitted, decoration: InputDecoration(prefixIcon: const Icon(Icons.search_rounded), hintText: hint, suffixIcon: const Icon(Icons.tune_rounded), contentPadding: const EdgeInsets.symmetric(vertical: 14)));
}

class EmptyState extends StatelessWidget {
  final IconData icon; final String title; final String subtitle;
  const EmptyState({super.key, required this.icon, required this.title, required this.subtitle});
  @override Widget build(BuildContext context) => Center(child: Padding(padding: const EdgeInsets.all(32), child: Column(mainAxisSize: MainAxisSize.min, children: [Icon(icon, size: 52, color: AppColors.purple), const SizedBox(height: 12), Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)), const SizedBox(height: 6), Text(subtitle, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted))])));
}

class ErrorState extends StatelessWidget {
  final Object error; final VoidCallback? retry;
  const ErrorState({super.key, required this.error, this.retry});
  @override Widget build(BuildContext context) => Center(child: Padding(padding: const EdgeInsets.all(28), child: Column(mainAxisSize: MainAxisSize.min, children: [const Icon(Icons.error_outline, color: AppColors.danger, size: 44), const SizedBox(height: 10), Text(error.toString(), textAlign: TextAlign.center), const SizedBox(height: 12), if (retry != null) FilledButton(onPressed: retry, child: const Text('Retry'))])));
}

class Pill extends StatelessWidget {
  final String label; final Color? color;
  const Pill(this.label, {super.key, this.color});
  @override Widget build(BuildContext context) => Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5), decoration: BoxDecoration(color: (color ?? AppColors.purple).withOpacity(.1), borderRadius: BorderRadius.circular(99)), child: Text(label, style: TextStyle(color: color ?? AppColors.purple, fontWeight: FontWeight.w700, fontSize: 12)));
}

class Thumbnail extends StatelessWidget {
  final String? imageUrl; final IconData icon; final double size;
  const Thumbnail({super.key, this.imageUrl, required this.icon, this.size = 78});
  @override Widget build(BuildContext context) {
    if (imageUrl != null && imageUrl!.isNotEmpty) return ClipRRect(borderRadius: BorderRadius.circular(16), child: Image.network(imageUrl!, width: size, height: size, fit: BoxFit.cover, errorBuilder: (_, __, ___) => _placeholder()));
    return _placeholder();
  }
  Widget _placeholder() => Container(width: size, height: size, decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFFE9E0FF), Color(0xFFD6C7FF)]), borderRadius: BorderRadius.circular(16)), child: Icon(icon, color: AppColors.purple, size: size * .38));
}

class CampusShell extends StatelessWidget {
  final Widget child; const CampusShell({super.key, required this.child});
  int _index(String location) {
    if (location.startsWith('/explore')) return 1;
    if (location.startsWith('/create')) return 2;
    if (location.startsWith('/chats') || location.startsWith('/chat/')) return 3;
    if (location.startsWith('/profile') || location.startsWith('/settings') || location.startsWith('/edit-profile') || location.startsWith('/my-listings')) return 4;
    return 0;
  }
  @override Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    final selected = _index(location);
    return Scaffold(
      body: SafeArea(child: child),
      bottomNavigationBar: NavigationBar(
        selectedIndex: selected,
        height: 72,
        onDestinationSelected: (i) => context.go(['/home','/explore','/create','/chats','/profile'][i]),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home_rounded), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.explore_outlined), selectedIcon: Icon(Icons.explore_rounded), label: 'Explore'),
          NavigationDestination(icon: Icon(Icons.add_circle_outline), selectedIcon: Icon(Icons.add_circle), label: 'Add'),
          NavigationDestination(icon: Icon(Icons.chat_bubble_outline), selectedIcon: Icon(Icons.chat_bubble), label: 'Chat'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}
