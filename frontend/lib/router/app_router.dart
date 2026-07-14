import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../screens/auth_screens.dart';
import '../screens/chat_screens.dart';
import '../screens/detail_screens.dart';
import '../screens/event_screens.dart';
import '../screens/home_screens.dart';
import '../screens/lost_found_screens.dart';
import '../screens/marketplace_screens.dart';
import '../screens/profile_screens.dart';
import '../screens/resource_screens.dart';
import '../screens/search_screen.dart';
import '../screens/utility_screens.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final auth = ref.watch(authControllerProvider);

  return GoRouter(
    initialLocation: auth.authenticated ? '/home' : '/welcome',
    redirect: (context, state) {
      if (auth.status == AuthStatus.initial) return null;
      final path = state.matchedLocation;
      final isPublic = path == '/welcome' ||
          path == '/login' ||
          path == '/register' ||
          path == '/forgot-password';

      if (!auth.authenticated && !isPublic) return '/login';
      if (auth.authenticated && isPublic) return '/home';
      return null;
    },
    routes: [
      GoRoute(
        path: '/welcome',
        builder: (_, __) => const WelcomeScreen(),
      ),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
      GoRoute(
        path: '/forgot-password',
        builder: (_, __) => const ForgotPasswordScreen(),
      ),
      ShellRoute(
        builder: (_, __, child) => CampusShell(child: child),
        routes: [
          GoRoute(path: '/home', builder: (_, __) => const HomeScreen()),
          GoRoute(path: '/explore', builder: (_, __) => const ExploreScreen()),
          GoRoute(path: '/create', builder: (_, __) => const CreateHubScreen()),
          GoRoute(path: '/chats', builder: (_, __) => const ChatsScreen()),
          GoRoute(path: '/profile', builder: (_, __) => const ProfileScreen()),
        ],
      ),
      GoRoute(
        path: '/marketplace',
        builder: (_, __) => const MarketplaceScreen(),
      ),
      GoRoute(
        path: '/marketplace/:id',
        builder: (_, state) => MarketplaceDetailScreen(
          id: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/lost-found',
        builder: (_, __) => const LostFoundScreen(),
      ),
      GoRoute(
        path: '/lost-found/:id',
        builder: (_, state) => LostFoundDetailScreen(id: state.pathParameters['id']!),
      ),
      GoRoute(path: '/events', builder: (_, __) => const EventsScreen()),
      GoRoute(
        path: '/events/:id',
        builder: (_, state) => EventDetailScreen(id: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/chat/:id',
        builder: (_, state) => ChatRoomScreen(
          chatId: state.pathParameters['id']!,
          name: state.uri.queryParameters['name'] ?? 'Campus Chat',
        ),
      ),
      GoRoute(
        path: '/notifications',
        builder: (_, __) => const NotificationsScreen(),
      ),
      GoRoute(path: '/saved', builder: (_, __) => const SavedScreen()),
      GoRoute(
        path: '/search',
        builder: (_, state) => SearchScreen(
          initialQuery: state.uri.queryParameters['q'] ?? '',
        ),
      ),
      GoRoute(
        path: '/settings',
        builder: (_, __) => const SettingsScreen(),
      ),
      GoRoute(
        path: '/edit-profile',
        builder: (_, __) => const EditProfileScreen(),
      ),
      GoRoute(
        path: '/my-listings',
        builder: (_, __) => const MyListingsScreen(),
      ),
      GoRoute(path: '/notes', builder: (_, __) => const NotesScreen()),
      GoRoute(path: '/pyq', builder: (_, __) => const PyqScreen()),
      GoRoute(path: '/clubs', builder: (_, __) => const ClubsScreen()),
      GoRoute(
        path: '/campus-map',
        builder: (_, __) => const CampusMapScreen(),
      ),
      GoRoute(
        path: '/create/marketplace',
        builder: (_, __) => const CreateMarketplaceScreen(),
      ),
      GoRoute(
        path: '/create/lost-found',
        builder: (_, __) => const CreateLostFoundScreen(),
      ),
      GoRoute(
        path: '/create/event',
        builder: (_, __) => const CreateEventScreen(),
      ),
    ],
  );
});
