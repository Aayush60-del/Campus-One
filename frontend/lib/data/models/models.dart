class User {
  final String id;
  final String fullName;
  final String email;
  final String? username;
  final String? avatarUrl;
  final List<String> roles;
  const User({required this.id, required this.fullName, required this.email, this.username, this.avatarUrl, this.roles = const []});
  factory User.fromJson(Map<String, dynamic> json) => User(
    id: json['id']?.toString() ?? '',
    fullName: json['fullName']?.toString() ?? json['name']?.toString() ?? 'Student',
    email: json['email']?.toString() ?? '',
    username: json['username']?.toString(),
    avatarUrl: json['avatarUrl']?.toString() ?? _nestedString(json['avatar'], 'secureUrl'),
    roles: (json['roles'] as List? ?? const []).map((e) => e is Map ? e['name']?.toString() ?? '' : e.toString()).where((e) => e.isNotEmpty).toList(),
  );
  Map<String, dynamic> toJson() => {'id': id, 'fullName': fullName, 'email': email, 'username': username, 'avatarUrl': avatarUrl, 'roles': roles};
}

class AuthSession {
  final User user;
  final String accessToken;
  final String refreshToken;
  const AuthSession({required this.user, required this.accessToken, required this.refreshToken});
}

class Profile {
  final String? id;
  final String? userId;
  final String collegeName;
  final String course;
  final String branch;
  final int? year;
  final int? semester;
  final String? bio;
  final List<String> interests;
  final List<String> skills;
  final String? avatarUrl;
  const Profile({this.id, this.userId, this.collegeName = '', this.course = '', this.branch = '', this.year, this.semester, this.bio, this.interests = const [], this.skills = const [], this.avatarUrl});
  factory Profile.fromJson(Map<String, dynamic> json) => Profile(
    id: json['id']?.toString(), userId: json['userId']?.toString(),
    collegeName: json['collegeName']?.toString() ?? '', course: json['course']?.toString() ?? '', branch: json['branch']?.toString() ?? '',
    year: int.tryParse('${json['year'] ?? ''}'), semester: int.tryParse('${json['semester'] ?? ''}'), bio: json['bio']?.toString(),
    interests: (json['interests'] as List? ?? const []).map((e) => e.toString()).toList(),
    skills: (json['skills'] as List? ?? const []).map((e) => e.toString()).toList(),
    avatarUrl: _nestedString(json['avatar'], 'secureUrl') ?? json['avatarUrl']?.toString(),
  );
  Map<String, dynamic> toUpdateJson() => {'collegeName': collegeName, 'course': course, 'branch': branch, if (year != null) 'year': year, if (semester != null) 'semester': semester, 'bio': bio, 'interests': interests, 'skills': skills};
}

class MarketplaceListing {
  final String id; final String title; final String description; final String category; final double price; final String condition; final String locationName; final bool negotiable; final String status; final String? imageUrl; final bool saved; final User? seller;
  const MarketplaceListing({required this.id, required this.title, required this.description, required this.category, required this.price, required this.condition, required this.locationName, this.negotiable = false, this.status = 'ACTIVE', this.imageUrl, this.saved = false, this.seller});
  factory MarketplaceListing.fromJson(Map<String, dynamic> j) => MarketplaceListing(
    id: '${j['id'] ?? ''}', title: '${j['title'] ?? ''}', description: '${j['description'] ?? ''}', category: '${j['category'] ?? 'Other'}',
    price: double.tryParse('${j['price'] ?? 0}') ?? 0, condition: '${j['condition'] ?? 'GOOD'}', locationName: '${j['locationName'] ?? j['location'] ?? 'Campus'}',
    negotiable: j['isNegotiable'] == true, status: '${j['status'] ?? 'ACTIVE'}', saved: j['isSaved'] == true || j['saved'] == true,
    imageUrl: _mediaUrl(j), seller: j['seller'] is Map<String, dynamic> ? User.fromJson(j['seller']) : null,
  );
}

class LostFoundItem {
  final String id; final String type; final String title; final String description; final String category; final String locationName; final String status; final double? rewardAmount; final String? imageUrl; final bool verified;
  const LostFoundItem({required this.id, required this.type, required this.title, required this.description, required this.category, required this.locationName, this.status = 'OPEN', this.rewardAmount, this.imageUrl, this.verified = false});
  factory LostFoundItem.fromJson(Map<String, dynamic> j) => LostFoundItem(
    id: '${j['id'] ?? ''}', type: '${j['type'] ?? 'LOST'}', title: '${j['title'] ?? ''}', description: '${j['description'] ?? ''}', category: '${j['category'] ?? 'Other'}',
    locationName: '${j['locationName'] ?? j['location'] ?? 'Campus'}', status: '${j['status'] ?? 'OPEN'}', rewardAmount: double.tryParse('${j['rewardAmount'] ?? j['reward'] ?? ''}'), imageUrl: _mediaUrl(j), verified: j['verified'] == true,
  );
}

class CampusEvent {
  final String id; final String title; final String description; final String venue; final DateTime startAt; final String category; final String status; final int? capacity; final String? imageUrl; final bool registered;
  const CampusEvent({required this.id, required this.title, required this.description, required this.venue, required this.startAt, required this.category, this.status = 'PUBLISHED', this.capacity, this.imageUrl, this.registered = false});
  factory CampusEvent.fromJson(Map<String, dynamic> j) => CampusEvent(
    id: '${j['id'] ?? ''}', title: '${j['title'] ?? ''}', description: '${j['description'] ?? ''}', venue: '${j['venue'] ?? 'Campus'}',
    startAt: DateTime.tryParse('${j['startAt'] ?? ''}') ?? DateTime.now(), category: '${j['category'] ?? 'Campus'}', status: '${j['status'] ?? 'PUBLISHED'}',
    capacity: int.tryParse('${j['capacity'] ?? ''}'), imageUrl: _mediaUrl(j), registered: j['isRegistered'] == true || j['registered'] == true,
  );
}

class ChatPreview {
  final String id; final String type; final String name; final String lastMessage; final int unreadCount; final bool online; final String? avatarUrl;
  const ChatPreview({required this.id, required this.type, required this.name, required this.lastMessage, this.unreadCount = 0, this.online = false, this.avatarUrl});
  factory ChatPreview.fromJson(Map<String, dynamic> j) {
    final participants = j['participants'] as List? ?? const [];
    String name = j['title']?.toString() ?? '';
    if (name.isEmpty && participants.isNotEmpty && participants.first is Map) {
      final p = participants.first as Map;
      name = _nestedString(p['user'], 'fullName') ?? 'Campus chat';
    }
    return ChatPreview(id: '${j['id'] ?? ''}', type: '${j['type'] ?? 'DIRECT'}', name: name.isEmpty ? 'Campus chat' : name,
      lastMessage: _nestedString(j['lastMessage'], 'content') ?? 'Start a conversation', unreadCount: int.tryParse('${j['unreadCount'] ?? 0}') ?? 0,
      online: j['online'] == true, avatarUrl: j['avatar']?.toString());
  }
}

class ChatMessage {
  final String id; final String chatId; final String senderId; final String type; final String content; final DateTime createdAt; final bool own;
  const ChatMessage({required this.id, required this.chatId, required this.senderId, required this.type, required this.content, required this.createdAt, this.own = false});
  factory ChatMessage.fromJson(Map<String, dynamic> j, {String? currentUserId}) => ChatMessage(
    id: '${j['id'] ?? ''}', chatId: '${j['chatId'] ?? ''}', senderId: '${j['senderId'] ?? ''}', type: '${j['type'] ?? 'TEXT'}', content: '${j['content'] ?? ''}',
    createdAt: DateTime.tryParse('${j['createdAt'] ?? ''}') ?? DateTime.now(), own: currentUserId != null && '${j['senderId'] ?? ''}' == currentUserId,
  );
}

class AppNotification {
  final String id; final String type; final String title; final String body; final DateTime createdAt; final bool read;
  const AppNotification({required this.id, required this.type, required this.title, required this.body, required this.createdAt, this.read = false});
  factory AppNotification.fromJson(Map<String, dynamic> j) => AppNotification(id: '${j['id'] ?? ''}', type: '${j['type'] ?? 'SYSTEM'}', title: '${j['title'] ?? ''}', body: '${j['body'] ?? ''}', createdAt: DateTime.tryParse('${j['createdAt'] ?? ''}') ?? DateTime.now(), read: j['readAt'] != null);
}

String? _mediaUrl(Map<String, dynamic> json) {
  final media = json['media'];
  if (media is List && media.isNotEmpty && media.first is Map) {
    return media.first['secureUrl']?.toString() ?? media.first['url']?.toString();
  }
  return json['image']?.toString() ?? json['imageUrl']?.toString();
}

String? _nestedString(dynamic value, String key) {
  if (value is Map) return value[key]?.toString();
  return null;
}
