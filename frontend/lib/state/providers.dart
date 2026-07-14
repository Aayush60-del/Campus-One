import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/network/api_client.dart';
import '../core/socket/chat_socket_service.dart';
import '../core/storage/token_storage.dart';
import '../data/models/models.dart';
import '../data/repositories/repositories.dart';

final tokenStorageProvider = Provider((ref) => TokenStorage());
final apiClientProvider = Provider((ref) => ApiClient(ref.read(tokenStorageProvider)));
final chatSocketProvider = Provider((ref) => ChatSocketService(ref.read(tokenStorageProvider)));
final authRepositoryProvider = Provider((ref) => AuthRepository(ref.read(apiClientProvider), ref.read(tokenStorageProvider)));
final usersRepositoryProvider = Provider((ref) => UsersRepository(ref.read(apiClientProvider)));
final mediaRepositoryProvider = Provider((ref) => MediaRepository(ref.read(apiClientProvider)));
final profileRepositoryProvider = Provider((ref) => ProfileRepository(ref.read(apiClientProvider)));
final marketplaceRepositoryProvider = Provider((ref) => MarketplaceRepository(ref.read(apiClientProvider)));
final lostFoundRepositoryProvider = Provider((ref) => LostFoundRepository(ref.read(apiClientProvider)));
final eventsRepositoryProvider = Provider((ref) => EventsRepository(ref.read(apiClientProvider)));
final chatRepositoryProvider = Provider((ref) => ChatRepository(ref.read(apiClientProvider)));
final notificationsRepositoryProvider = Provider((ref) => NotificationsRepository(ref.read(apiClientProvider)));
final searchRepositoryProvider = Provider((ref) => SearchRepository(ref.read(apiClientProvider)));

enum AuthStatus { initial, loading, authenticated, unauthenticated, error }

class AuthState {
  final AuthStatus status; final User? user; final String? error;
  const AuthState({this.status = AuthStatus.initial, this.user, this.error});
  bool get loading => status == AuthStatus.initial || status == AuthStatus.loading;
  bool get authenticated => user != null;
  AuthState copyWith({AuthStatus? status, User? user, bool clearUser = false, String? error}) => AuthState(status: status ?? this.status, user: clearUser ? null : (user ?? this.user), error: error);
}

class AuthController extends StateNotifier<AuthState> {
  final AuthRepository repository; final TokenStorage storage; final ChatSocketService socket;
  AuthController(this.repository, this.storage, this.socket, ApiClient api) : super(const AuthState()) {
    api.onSessionExpired = sessionExpired;
    _restore();
  }
  Future<void> _restore() async {
    final access = await storage.accessToken();
    final refresh = await storage.refreshToken();
    if ((access == null || access.isEmpty) && (refresh == null || refresh.isEmpty)) {
      state = const AuthState(status: AuthStatus.unauthenticated);
      return;
    }
    try {
      final user = await repository.me();
      await storage.saveUser(user);
      state = AuthState(status: AuthStatus.authenticated, user: user);
      await socket.connect();
    } catch (e) {
      await storage.clearTokens();
      state = AuthState(status: AuthStatus.unauthenticated, error: _message(e));
    }
  }
  Future<bool> login(String email, String password) async {
    state = state.copyWith(status: AuthStatus.loading, error: null);
    try { final session = await repository.login(email, password); await storage.saveSession(session); state = AuthState(status: AuthStatus.authenticated, user: session.user); await socket.connect(); return true; }
    catch (e) { state = AuthState(status: AuthStatus.error, error: _message(e)); return false; }
  }
  Future<bool> register(String fullName, String email, String username, String password) async {
    state = state.copyWith(status: AuthStatus.loading, error: null);
    try { final session = await repository.register(fullName: fullName, email: email, username: username, password: password); await storage.saveSession(session); state = AuthState(status: AuthStatus.authenticated, user: session.user); await socket.connect(); return true; }
    catch (e) { state = AuthState(status: AuthStatus.error, error: _message(e)); return false; }
  }
  Future<void> logout() async { try { await repository.logout(); } finally { socket.disconnect(); state = const AuthState(status: AuthStatus.unauthenticated); } }
  void sessionExpired() { socket.disconnect(); state = const AuthState(status: AuthStatus.unauthenticated); }
  String _message(Object e) {
    if (e is DioException && e.error is ApiException) return (e.error as ApiException).message;
    if (e is ApiException) return e.message;
    return 'Something went wrong. Please try again.';
  }
}

final authControllerProvider = StateNotifierProvider<AuthController, AuthState>((ref) => AuthController(ref.read(authRepositoryProvider), ref.read(tokenStorageProvider), ref.read(chatSocketProvider), ref.read(apiClientProvider)));
final profileProvider = FutureProvider<Profile>((ref) => ref.read(profileRepositoryProvider).me());
final marketplaceProvider = FutureProvider<List<MarketplaceListing>>((ref) => ref.read(marketplaceRepositoryProvider).list());
final lostFoundProvider = FutureProvider<List<LostFoundItem>>((ref) => ref.read(lostFoundRepositoryProvider).list());
final eventsProvider = FutureProvider<List<CampusEvent>>((ref) => ref.read(eventsRepositoryProvider).list());
final chatsProvider = FutureProvider<List<ChatPreview>>((ref) => ref.read(chatRepositoryProvider).chats());
final notificationsProvider = FutureProvider<List<AppNotification>>((ref) => ref.read(notificationsRepositoryProvider).list());

final savedItemsProvider = FutureProvider<List<Object>>((ref) async {
  final results = await Future.wait([
    ref.read(marketplaceRepositoryProvider).saved(),
    ref.read(lostFoundRepositoryProvider).bookmarks(),
    ref.read(eventsRepositoryProvider).bookmarks(),
  ]);
  return <Object>[...results[0], ...results[1], ...results[2]];
});
