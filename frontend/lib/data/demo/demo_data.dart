import '../models/models.dart';

const demoUser = User(id: 'demo-user', fullName: 'Ayush Negi', email: 'ayush@campusone.in', username: 'ayush_negi', roles: ['STUDENT']);
const demoProfile = Profile(id: 'demo-profile', userId: 'demo-user', collegeName: 'Chandigarh University', course: 'B.Tech', branch: 'CSE', year: 3, semester: 5, bio: 'Full-stack developer building AI, cloud and campus products.', interests: ['Coding', 'AI/ML', 'Gaming', 'Music'], skills: ['Flutter', 'Dart', 'Node.js', 'AWS']);

final demoListings = <MarketplaceListing>[
  const MarketplaceListing(id: 'listing-1', title: 'MacBook Air M1 (2020)', description: '8GB RAM, 256GB SSD, original charger included.', category: 'Electronics', price: 42000, condition: 'GOOD', locationName: 'Main Campus', negotiable: true, seller: User(id: 's1', fullName: 'Aman Verma', email: 'aman@campusone.in')),
  const MarketplaceListing(id: 'listing-2', title: 'Sony WH-1000XM4', description: 'Noise cancelling headphones in excellent condition.', category: 'Electronics', price: 8499, condition: 'LIKE_NEW', locationName: 'North Block'),
  const MarketplaceListing(id: 'listing-3', title: 'Atomic Habits', description: 'Clean copy with no highlighting.', category: 'Books', price: 299, condition: 'GOOD', locationName: 'Hostel 3'),
  const MarketplaceListing(id: 'listing-4', title: 'Study Desk with Chair', description: 'Strong wooden desk for hostel room.', category: 'Furniture', price: 2200, condition: 'GOOD', locationName: 'Hostel 1'),
];

final demoLostItems = <LostFoundItem>[
  const LostFoundItem(id: 'lost-1', type: 'LOST', title: 'Wireless Headphones', description: 'Black headphones lost near library ground floor.', category: 'Electronics', locationName: 'Library Block', rewardAmount: 500),
  const LostFoundItem(id: 'lost-2', type: 'LOST', title: 'Nike Backpack', description: 'Black backpack with notebooks inside.', category: 'Bags', locationName: 'Cafeteria', rewardAmount: 300),
  const LostFoundItem(id: 'found-1', type: 'FOUND', title: 'Student ID Card', description: 'Found near auditorium entrance.', category: 'IDs', locationName: 'Auditorium', verified: true),
  const LostFoundItem(id: 'found-2', type: 'FOUND', title: 'Silver Water Bottle', description: 'Found at sports complex locker room.', category: 'Other', locationName: 'Sports Complex', verified: true),
];

final demoEvents = <CampusEvent>[
  CampusEvent(id: 'event-1', title: 'TechNova 2026', description: 'Annual technology festival with talks, demos and hackathons.', venue: 'Main Auditorium', startAt: DateTime(2026, 8, 24, 10), category: 'TECH'),
  CampusEvent(id: 'event-2', title: 'AI and ML Workshop', description: 'Hands-on session on building intelligent applications.', venue: 'Lab 204, Tech Block', startAt: DateTime(2026, 8, 18, 14), category: 'WORKSHOP'),
  CampusEvent(id: 'event-3', title: 'Inter-College Basketball', description: 'Compete with the best campus teams.', venue: 'Sports Complex', startAt: DateTime(2026, 8, 20, 9), category: 'SPORTS'),
];

final demoChats = <ChatPreview>[
  const ChatPreview(id: 'chat-1', type: 'DIRECT', name: 'Ananya Sharma', lastMessage: 'Hey! Are we still on for the study session?', unreadCount: 2, online: true),
  const ChatPreview(id: 'chat-2', type: 'DIRECT', name: 'Rohan Verma', lastMessage: 'Thanks for sharing those notes 🙌', unreadCount: 1, online: true),
  const ChatPreview(id: 'chat-3', type: 'GROUP', name: 'Design Thinkers', lastMessage: 'Priya: Check out the new Figma file.', unreadCount: 5),
  const ChatPreview(id: 'chat-4', type: 'DIRECT', name: 'Priya Nair', lastMessage: 'Can you send me the presentation link?', online: true),
];

final demoMessages = <ChatMessage>[
  ChatMessage(id: 'm1', chatId: 'chat-1', senderId: demoUser.id, type: 'TEXT', content: 'Hey Ananya, did you see a silver MacBook around the library?', createdAt: DateTime.now().subtract(const Duration(minutes: 4)), own: true),
  ChatMessage(id: 'm2', chatId: 'chat-1', senderId: 'other', type: 'TEXT', content: 'Yes, I saw one near the second floor study area.', createdAt: DateTime.now().subtract(const Duration(minutes: 3))),
  ChatMessage(id: 'm3', chatId: 'chat-1', senderId: demoUser.id, type: 'TEXT', content: 'That might be mine. Thanks!', createdAt: DateTime.now().subtract(const Duration(minutes: 2)), own: true),
];

final demoNotifications = <AppNotification>[
  AppNotification(id: 'n1', type: 'LOST_FOUND', title: 'Possible match found', body: 'Someone reported an item similar to your lost item.', createdAt: DateTime.now().subtract(const Duration(minutes: 12))),
  AppNotification(id: 'n2', type: 'EVENT', title: 'Event reminder', body: 'AI and ML Workshop starts tomorrow at 2 PM.', createdAt: DateTime.now().subtract(const Duration(hours: 2))),
  AppNotification(id: 'n3', type: 'MARKETPLACE', title: 'New marketplace message', body: 'A student is interested in your listing.', createdAt: DateTime.now().subtract(const Duration(hours: 5)), read: true),
];
