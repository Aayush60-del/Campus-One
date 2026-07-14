import 'dart:io';
import 'package:dio/dio.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/storage/token_storage.dart';
import '../demo/demo_data.dart';
import '../models/models.dart';

class AuthRepository {
  final ApiClient api; final TokenStorage storage;
  AuthRepository(this.api, this.storage);

  AuthSession _sessionFrom(dynamic payload) {
    final p = payload is Map<String, dynamic> ? payload : <String, dynamic>{};
    final tokens = p['tokens'] is Map<String, dynamic> ? p['tokens'] as Map<String, dynamic> : p;
    if (p['user'] is! Map || tokens['accessToken'] == null || tokens['refreshToken'] == null) {
      throw const ApiException('The authentication response was incomplete.');
    }
    final userMap = Map<String, dynamic>.from(p['user'] as Map);
    return AuthSession(user: User.fromJson(userMap), accessToken: '${tokens['accessToken']}', refreshToken: '${tokens['refreshToken']}');
  }

  Future<AuthSession> login(String email, String password) async {
    if (AppConfig.demoMode) return const AuthSession(user: demoUser, accessToken: 'demo-access', refreshToken: 'demo-refresh');
    final response = await api.dio.post('/auth/login', data: {'email': email, 'password': password});
    return _sessionFrom(api.unwrap(response.data));
  }

  Future<AuthSession> register({required String fullName, required String email, String? username, required String password}) async {
    if (AppConfig.demoMode) return const AuthSession(user: demoUser, accessToken: 'demo-access', refreshToken: 'demo-refresh');
    final response = await api.dio.post('/auth/register', data: {'fullName': fullName, 'email': email, if (username != null && username.isNotEmpty) 'username': username, 'password': password});
    final payload = api.unwrap(response.data);
    final p = payload is Map<String, dynamic> ? payload : <String, dynamic>{};
    if (p['accessToken'] != null || p['tokens'] != null) return _sessionFrom(payload);
    return login(email, password);
  }

  Future<void> logout() async {
    final refresh = await storage.refreshToken();
    try {
      if (!AppConfig.demoMode && refresh != null) {
        await api.dio.post('/auth/logout', data: {'refreshToken': refresh});
      }
    } finally {
      await storage.clearTokens();
    }
  }

  Future<void> logoutAll() async {
    if (!AppConfig.demoMode) await api.dio.post('/auth/logout-all');
    await storage.clearTokens();
  }

  Future<void> forgotPassword(String email) async {
    if (!AppConfig.demoMode) await api.dio.post('/auth/forgot-password', data: {'email': email});
  }

  Future<void> resetPassword(String token, String newPassword) async {
    if (!AppConfig.demoMode) await api.dio.post('/auth/reset-password', data: {'token': token, 'newPassword': newPassword});
  }

  Future<void> verifyEmail(String token) async {
    if (!AppConfig.demoMode) await api.dio.post('/auth/verify-email', data: {'token': token});
  }

  Future<void> sendOtp(String email, String purpose) async {
    if (!AppConfig.demoMode) await api.dio.post('/auth/send-otp', data: {'email': email, 'purpose': purpose});
  }

  Future<void> verifyOtp(String email, String otp, String purpose) async {
    if (!AppConfig.demoMode) await api.dio.post('/auth/verify-otp', data: {'email': email, 'otp': otp, 'purpose': purpose});
  }

  Future<List<Map<String, dynamic>>> sessions() async {
    if (AppConfig.demoMode) return const [];
    final response = await api.dio.get('/auth/sessions');
    return api.listFrom(response.data).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
  }

  Future<void> revokeSession(String sessionId) async {
    if (!AppConfig.demoMode) await api.dio.delete('/auth/sessions/$sessionId');
  }

  Future<User> me() async {
    if (AppConfig.demoMode) return demoUser;
    final response = await api.dio.get('/users/me');
    return User.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }
}

class UsersRepository {
  final ApiClient api;
  UsersRepository(this.api);

  Future<User> me() async {
    if (AppConfig.demoMode) return demoUser;
    final response = await api.dio.get('/users/me');
    return User.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }

  Future<User> updateMe({String? fullName, String? username, String? phone}) async {
    final body = {if (fullName != null) 'fullName': fullName, if (username != null) 'username': username, if (phone != null) 'phone': phone};
    if (AppConfig.demoMode) return User.fromJson({...demoUser.toJson(), ...body});
    final response = await api.dio.patch('/users/me', data: body);
    return User.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }

  Future<User> publicUser(String id) async {
    final response = await api.dio.get('/users/$id');
    return User.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }

  Future<void> deleteMe() async {
    if (!AppConfig.demoMode) await api.dio.delete('/users/me');
  }
}

class ProfileRepository {
  final ApiClient api; ProfileRepository(this.api);
  Future<Profile> me() async {
    if (AppConfig.demoMode) return demoProfile;
    final response = await api.dio.get('/profiles/me');
    return Profile.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }
  Future<Profile> update(Map<String, dynamic> values) async {
    if (AppConfig.demoMode) return Profile.fromJson(values);
    final response = await api.dio.patch('/profiles/me', data: values);
    return Profile.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }
  Future<void> uploadAvatar(File file) async {
    if (AppConfig.demoMode) return;
    final form = FormData.fromMap({'file': await MultipartFile.fromFile(file.path)});
    try {
      await api.dio.post('/profiles/me/avatar', data: form);
    } on DioException catch (error) {
      final apiError = error.error;
      if (error.response?.statusCode == 503 || apiError is ApiException && apiError.code == 'STORAGE_NOT_CONFIGURED') {
        throw const ApiException('Media uploads are not configured for this environment.', code: 'STORAGE_NOT_CONFIGURED', statusCode: 503);
      }
      rethrow;
    }
  }
  Future<void> removeAvatar() async { if (!AppConfig.demoMode) await api.dio.delete('/profiles/me/avatar'); }
  Future<Profile> publicProfile(String userId) async {
    final response = await api.dio.get('/profiles/$userId');
    return Profile.fromJson(Map<String, dynamic>.from(api.unwrap(response.data) as Map));
  }
}

class MediaRepository {
  final ApiClient api;
  MediaRepository(this.api);

  Future<String> upload(File file, {String? folder}) async {
    if (AppConfig.demoMode) throw const ApiException('Media upload is unavailable in demo mode.');
    final form = FormData.fromMap({'file': await MultipartFile.fromFile(file.path), if (folder != null) 'folder': folder});
    try {
      final response = await api.dio.post('/media/upload', data: form);
      final data = Map<String, dynamic>.from(api.unwrap(response.data) as Map);
      final id = data['id']?.toString();
      if (id == null || id.isEmpty) throw const ApiException('Media upload returned no media ID.');
      return id;
    } on DioException catch (error) {
      if (error.response?.statusCode == 503) {
        throw const ApiException('Media uploads are not configured for this environment.', code: 'STORAGE_NOT_CONFIGURED', statusCode: 503);
      }
      rethrow;
    }
  }

  Future<void> delete(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/media/$id'); }
}

class MarketplaceRepository {
  final ApiClient api; MarketplaceRepository(this.api);
  Future<ApiPage<MarketplaceListing>> page({String? cursor, int limit = 20, Map<String, dynamic>? filters}) async {
    final r = await api.dio.get('/marketplace/listings', queryParameters: {...?filters, if (cursor != null) 'cursor': cursor, 'limit': limit});
    return api.pageFrom(r.data, MarketplaceListing.fromJson);
  }
  Future<List<MarketplaceListing>> list({String? search, String? category}) async {
    if (AppConfig.demoMode) return demoListings.where((e) => (search == null || e.title.toLowerCase().contains(search.toLowerCase())) && (category == null || category == 'All' || e.category == category)).toList();
    final r = await api.dio.get('/marketplace/listings', queryParameters: {if (search?.isNotEmpty == true) 'q': search, if (category != null && category != 'All') 'category': category});
    return api.listFrom(r.data).map((e) => MarketplaceListing.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<MarketplaceListing> one(String id) async {
    if (AppConfig.demoMode) return demoListings.firstWhere((e) => e.id == id, orElse: () => demoListings.first);
    final r = await api.dio.get('/marketplace/listings/$id');
    return MarketplaceListing.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<List<MarketplaceListing>> saved() async {
    if (AppConfig.demoMode) return [demoListings.first];
    final r = await api.dio.get('/marketplace/listings/me/saved');
    return api.listFrom(r.data).map((e) => MarketplaceListing.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<void> save(String id) async { if (!AppConfig.demoMode) await api.dio.post('/marketplace/listings/$id/save'); }
  Future<void> unsave(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/marketplace/listings/$id/save'); }
  Future<MarketplaceListing> create(Map<String, dynamic> body) async {
    if (AppConfig.demoMode) return MarketplaceListing.fromJson({...body, 'id': 'demo-${DateTime.now().millisecondsSinceEpoch}'});
    final r = await api.dio.post('/marketplace/listings', data: body);
    return MarketplaceListing.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<MarketplaceListing> update(String id, Map<String, dynamic> body) async {
    final r = await api.dio.patch('/marketplace/listings/$id', data: body);
    return MarketplaceListing.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<void> remove(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/marketplace/listings/$id'); }
  Future<void> updateStatus(String id, String status) async { if (!AppConfig.demoMode) await api.dio.patch('/marketplace/listings/$id/status', data: {'status': status}); }
  Future<void> attachImages(String id, List<String> mediaIds) async { if (!AppConfig.demoMode) await api.dio.post('/marketplace/listings/$id/images', data: {'mediaIds': mediaIds}); }
  Future<void> report(String id, String reason, {String? description}) async { if (!AppConfig.demoMode) await api.dio.post('/marketplace/listings/$id/report', data: {'reason': reason, if (description != null) 'description': description}); }
}

class LostFoundRepository {
  final ApiClient api; LostFoundRepository(this.api);
  Future<ApiPage<LostFoundItem>> page({String? cursor, int limit = 20, Map<String, dynamic>? filters}) async {
    final r = await api.dio.get('/lost-found', queryParameters: {...?filters, if (cursor != null) 'cursor': cursor, 'limit': limit});
    return api.pageFrom(r.data, LostFoundItem.fromJson);
  }
  Future<List<LostFoundItem>> list({String? type}) async {
    if (AppConfig.demoMode) return demoLostItems.where((e) => type == null || e.type == type).toList();
    final r = await api.dio.get('/lost-found', queryParameters: {if (type != null) 'type': type});
    return api.listFrom(r.data).map((e) => LostFoundItem.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<LostFoundItem> one(String id) async {
    if (AppConfig.demoMode) return demoLostItems.firstWhere((e) => e.id == id, orElse: () => demoLostItems.first);
    final r = await api.dio.get('/lost-found/$id');
    return LostFoundItem.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<List<LostFoundItem>> bookmarks() async {
    if (AppConfig.demoMode) return [demoLostItems.first];
    final r = await api.dio.get('/lost-found/me/bookmarks');
    return api.listFrom(r.data).map((e) => LostFoundItem.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<void> bookmark(String id) async { if (!AppConfig.demoMode) await api.dio.post('/lost-found/$id/bookmark'); }
  Future<void> unbookmark(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/lost-found/$id/bookmark'); }
  Future<void> claim(String id, String description) async { if (!AppConfig.demoMode) await api.dio.post('/lost-found/$id/claim', data: {'message': description}); }
  Future<LostFoundItem> create(Map<String, dynamic> body) async {
    if (AppConfig.demoMode) return LostFoundItem.fromJson({...body, 'id': 'demo-${DateTime.now().millisecondsSinceEpoch}'});
    final r = await api.dio.post('/lost-found', data: body);
    return LostFoundItem.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<LostFoundItem> update(String id, Map<String, dynamic> body) async {
    final r = await api.dio.patch('/lost-found/$id', data: body);
    return LostFoundItem.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<void> remove(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/lost-found/$id'); }
  Future<void> updateStatus(String id, String status) async { if (!AppConfig.demoMode) await api.dio.patch('/lost-found/$id/status', data: {'status': status}); }
  Future<void> attachImages(String id, List<String> mediaIds) async { if (!AppConfig.demoMode) await api.dio.post('/lost-found/$id/images', data: {'mediaIds': mediaIds}); }
  Future<List<Map<String, dynamic>>> claims(String id) async {
    if (AppConfig.demoMode) return const [];
    final r = await api.dio.get('/lost-found/$id/claims');
    return api.listFrom(r.data).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
  }
  Future<void> reviewClaim(String id, String claimId, String status) async { if (!AppConfig.demoMode) await api.dio.patch('/lost-found/$id/claims/$claimId', data: {'status': status}); }
  Future<void> report(String id, String reason, {String? description}) async { if (!AppConfig.demoMode) await api.dio.post('/lost-found/$id/report', data: {'reason': reason, if (description != null) 'description': description}); }
}

class EventsRepository {
  final ApiClient api; EventsRepository(this.api);
  Future<ApiPage<CampusEvent>> page({String? cursor, int limit = 20, Map<String, dynamic>? filters}) async {
    final r = await api.dio.get('/events', queryParameters: {...?filters, if (cursor != null) 'cursor': cursor, 'limit': limit});
    return api.pageFrom(r.data, CampusEvent.fromJson);
  }
  Future<List<CampusEvent>> list() async {
    if (AppConfig.demoMode) return demoEvents;
    final r = await api.dio.get('/events');
    return api.listFrom(r.data).map((e) => CampusEvent.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<CampusEvent> one(String id) async {
    if (AppConfig.demoMode) return demoEvents.firstWhere((e) => e.id == id, orElse: () => demoEvents.first);
    final r = await api.dio.get('/events/$id');
    return CampusEvent.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<List<CampusEvent>> bookmarks() async {
    if (AppConfig.demoMode) return [demoEvents.first];
    final r = await api.dio.get('/events/me/bookmarks');
    return api.listFrom(r.data).map((e) => CampusEvent.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<void> register(String id) async { if (!AppConfig.demoMode) await api.dio.post('/events/$id/register'); }
  Future<void> cancelRegistration(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/events/$id/register'); }
  Future<void> bookmark(String id) async { if (!AppConfig.demoMode) await api.dio.post('/events/$id/bookmark'); }
  Future<void> unbookmark(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/events/$id/bookmark'); }
  Future<CampusEvent> create(Map<String, dynamic> body) async {
    if (AppConfig.demoMode) return CampusEvent.fromJson({...body, 'id': 'demo-${DateTime.now().millisecondsSinceEpoch}'});
    final r = await api.dio.post('/events', data: body);
    return CampusEvent.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<CampusEvent> update(String id, Map<String, dynamic> body) async {
    final r = await api.dio.patch('/events/$id', data: body);
    return CampusEvent.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<void> remove(String id) async { if (!AppConfig.demoMode) await api.dio.delete('/events/$id'); }
  Future<void> updateStatus(String id, String status) async { if (!AppConfig.demoMode) await api.dio.patch('/events/$id/status', data: {'status': status}); }
  Future<void> attachImages(String id, List<String> mediaIds) async { if (!AppConfig.demoMode) await api.dio.post('/events/$id/images', data: {'mediaIds': mediaIds}); }
  Future<List<Map<String, dynamic>>> registrations(String id) async {
    if (AppConfig.demoMode) return const [];
    final r = await api.dio.get('/events/$id/registrations');
    return api.listFrom(r.data).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
  }
  Future<void> report(String id, String reason, {String? description}) async { if (!AppConfig.demoMode) await api.dio.post('/events/$id/report', data: {'reason': reason, if (description != null) 'description': description}); }
}

class ChatRepository {
  final ApiClient api; ChatRepository(this.api);
  Future<ApiPage<ChatPreview>> chatPage({String? cursor, int limit = 20, String? type}) async {
    final r = await api.dio.get('/chats', queryParameters: {if (cursor != null) 'cursor': cursor, 'limit': limit, if (type != null) 'type': type});
    return api.pageFrom(r.data, ChatPreview.fromJson);
  }
  Future<ApiPage<ChatMessage>> messagePage(String chatId, {String? cursor, int limit = 20, String? userId}) async {
    final r = await api.dio.get('/chats/$chatId/messages', queryParameters: {if (cursor != null) 'cursor': cursor, 'limit': limit, 'sort': 'latest'});
    return api.pageFrom(r.data, (json) => ChatMessage.fromJson(json, currentUserId: userId));
  }
  Future<List<ChatPreview>> chats() async {
    if (AppConfig.demoMode) return demoChats;
    final r = await api.dio.get('/chats');
    return api.listFrom(r.data).map((e) => ChatPreview.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<List<ChatMessage>> messages(String chatId, {String? userId}) async {
    if (AppConfig.demoMode) return demoMessages.where((e) => e.chatId == chatId).toList();
    final r = await api.dio.get('/chats/$chatId/messages');
    return api.listFrom(r.data).map((e) => ChatMessage.fromJson(Map<String, dynamic>.from(e as Map), currentUserId: userId)).toList();
  }
  Future<ChatMessage> send(String chatId, String content, {String? userId}) async {
    if (AppConfig.demoMode) return ChatMessage(id: DateTime.now().microsecondsSinceEpoch.toString(), chatId: chatId, senderId: userId ?? demoUser.id, type: 'TEXT', content: content, createdAt: DateTime.now(), own: true);
    final r = await api.dio.post('/chats/$chatId/messages', data: {'type': 'TEXT', 'content': content});
    return ChatMessage.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map), currentUserId: userId);
  }
  Future<ChatPreview> one(String id) async {
    final r = await api.dio.get('/chats/$id');
    return ChatPreview.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<ChatPreview> direct(String participantId) async {
    final r = await api.dio.post('/chats/direct', data: {'participantId': participantId});
    return ChatPreview.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<ChatPreview> group(String title, List<String> participantIds, {String? initialMessage}) async {
    final r = await api.dio.post('/chats/group', data: {'title': title, 'participantIds': participantIds, if (initialMessage != null) 'initialMessage': initialMessage});
    return ChatPreview.fromJson(Map<String, dynamic>.from(api.unwrap(r.data) as Map));
  }
  Future<void> updateTitle(String id, String title) async { await api.dio.patch('/chats/$id', data: {'title': title}); }
  Future<void> addParticipants(String id, List<String> userIds) async { await api.dio.post('/chats/$id/participants', data: {'userIds': userIds}); }
  Future<void> removeParticipant(String id, String userId) async { await api.dio.delete('/chats/$id/participants/$userId'); }
  Future<void> editMessage(String id, String content) async { await api.dio.patch('/messages/$id', data: {'content': content}); }
  Future<void> deleteMessage(String id) async { await api.dio.delete('/messages/$id'); }
  Future<void> markDelivered(String id) async { await api.dio.post('/messages/$id/delivered'); }
  Future<void> markRead(String id) async { await api.dio.post('/messages/$id/read'); }
  Future<void> reportMessage(String id, String reason, {String? description}) async { await api.dio.post('/messages/$id/report', data: {'reason': reason, if (description != null) 'description': description}); }
}

class NotificationsRepository {
  final ApiClient api; NotificationsRepository(this.api);
  Future<ApiPage<AppNotification>> page({String? cursor, int limit = 20, bool unreadOnly = false}) async {
    final r = await api.dio.get('/notifications', queryParameters: {if (cursor != null) 'cursor': cursor, 'limit': limit, if (unreadOnly) 'unreadOnly': true});
    return api.pageFrom(r.data, AppNotification.fromJson);
  }
  Future<List<AppNotification>> list() async {
    if (AppConfig.demoMode) return demoNotifications;
    final r = await api.dio.get('/notifications');
    return api.listFrom(r.data).map((e) => AppNotification.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }
  Future<void> markRead(String id) async { if (!AppConfig.demoMode) await api.dio.patch('/notifications/$id/read'); }
  Future<void> markAllRead() async { if (!AppConfig.demoMode) await api.dio.patch('/notifications/read-all'); }
  Future<int> unreadCount() async {
    if (AppConfig.demoMode) return demoNotifications.where((e) => !e.read).length;
    final r = await api.dio.get('/notifications/unread-count');
    final data = Map<String, dynamic>.from(api.unwrap(r.data) as Map);
    return int.tryParse('${data['count'] ?? 0}') ?? 0;
  }
  Future<Map<String, dynamic>> preferences() async {
    if (AppConfig.demoMode) return const {};
    final r = await api.dio.get('/notifications/preferences');
    return Map<String, dynamic>.from(api.unwrap(r.data) as Map);
  }
  Future<void> updatePreferences(Map<String, bool> values) async { if (!AppConfig.demoMode) await api.dio.patch('/notifications/preferences', data: values); }
  Future<void> registerDeviceToken({required String platform, required String token, String? deviceId, String? appVersion}) async {
    if (!AppConfig.demoMode) await api.dio.post('/notifications/device-token', data: {'platform': platform, 'token': token, if (deviceId != null) 'deviceId': deviceId, if (appVersion != null) 'appVersion': appVersion});
  }
  Future<void> removeDeviceToken({String? token, String? deviceId}) async {
    if (!AppConfig.demoMode) await api.dio.delete('/notifications/device-token', data: {'token': token, 'deviceId': deviceId});
  }
}

class SearchRepository {
  final ApiClient api; SearchRepository(this.api);
  Future<Map<String, dynamic>> global(String query, {CancelToken? cancelToken}) async {
    if (AppConfig.demoMode) return {'marketplace': demoListings.where((e) => e.title.toLowerCase().contains(query.toLowerCase())).toList(), 'lostFound': demoLostItems.where((e) => e.title.toLowerCase().contains(query.toLowerCase())).toList(), 'events': demoEvents.where((e) => e.title.toLowerCase().contains(query.toLowerCase())).toList()};
    final r = await api.dio.get('/search', queryParameters: {'q': query}, cancelToken: cancelToken);
    final value = api.unwrap(r.data);
    if (value is! Map) return <String, dynamic>{};
    final groups = value['groups'];
    if (groups is! Map) return <String, dynamic>{};
    List<Map<String, dynamic>> group(String key) {
      final rawGroup = groups[key];
      final items = rawGroup is Map && rawGroup['items'] is List ? rawGroup['items'] as List : const [];
      return items.whereType<Map>().map((raw) {
        final item = Map<String, dynamic>.from(raw);
        final metadata = item['metadata'] is Map ? Map<String, dynamic>.from(item['metadata'] as Map) : <String, dynamic>{};
        return <String, dynamic>{...item, ...metadata, if (metadata['lostFoundType'] != null) 'type': metadata['lostFoundType']};
      }).toList();
    }
    return {
      'users': group('users'),
      'events': group('events'),
      'marketplace': group('marketplace'),
      'lostFound': group('lost_found'),
    };
  }
  Future<List<dynamic>> scoped(String scope, String query, {String? cursor, int limit = 20, CancelToken? cancelToken}) async {
    final r = await api.dio.get('/search/$scope', queryParameters: {'q': query, 'limit': limit, if (cursor != null) 'cursor': cursor}, cancelToken: cancelToken);
    return api.listFrom(r.data);
  }
}
