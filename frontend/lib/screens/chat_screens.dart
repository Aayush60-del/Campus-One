import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';
import '../data/models/models.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class ChatsScreen extends ConsumerWidget {
  const ChatsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncChats = ref.watch(chatsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Chats'),
        actions: [
          IconButton(
            onPressed: () {},
            icon: const Icon(Icons.edit_square),
          ),
        ],
      ),
      body: asyncChats.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorState(
          error: error,
          retry: () => ref.invalidate(chatsProvider),
        ),
        data: (chats) => ListView.separated(
          padding: const EdgeInsets.all(20),
          itemCount: chats.length,
          separatorBuilder: (_, __) => const Divider(height: 22),
          itemBuilder: (context, index) {
            final chat = chats[index];
            return ListTile(
              onTap: () => context.push(
                '/chat/${chat.id}?name=${Uri.encodeComponent(chat.name)}',
              ),
              contentPadding: EdgeInsets.zero,
              leading: Stack(
                children: [
                  AppAvatar(
                    name: chat.name,
                    imageUrl: chat.avatarUrl,
                    radius: 27,
                  ),
                  if (chat.online)
                    Positioned(
                      right: 0,
                      bottom: 1,
                      child: Container(
                        width: 13,
                        height: 13,
                        decoration: BoxDecoration(
                          color: AppColors.success,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                      ),
                    ),
                ],
              ),
              title: Text(
                chat.name,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              subtitle: Text(
                chat.lastMessage,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              trailing: chat.unreadCount > 0
                  ? CircleAvatar(
                      radius: 11,
                      backgroundColor: AppColors.purple,
                      child: Text(
                        '${chat.unreadCount}',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    )
                  : null,
            );
          },
        ),
      ),
    );
  }
}

class ChatRoomScreen extends ConsumerStatefulWidget {
  final String chatId;
  final String name;

  const ChatRoomScreen({
    super.key,
    required this.chatId,
    required this.name,
  });

  @override
  ConsumerState<ChatRoomScreen> createState() => _ChatRoomScreenState();
}

class _ChatRoomScreenState extends ConsumerState<ChatRoomScreen> {
  final textController = TextEditingController();
  final scrollController = ScrollController();
  final List<ChatMessage> messages = [];
  Timer? typingTimer;
  bool someoneTyping = false;
  bool loadingMessages = true;
  Object? loadError;
  bool sending = false;

  @override
  void initState() {
    super.initState();
    _load();
    _connectSocket();
  }

  @override
  void dispose() {
    final service = ref.read(chatSocketProvider);
    typingTimer?.cancel();
    service.typingStop(widget.chatId);
    service.leave(widget.chatId);
    service.off('message:new');
    service.off('typing:start');
    service.off('typing:stop');
    textController.dispose();
    scrollController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final user = ref.read(authControllerProvider).user;
      final loaded = await ref.read(chatRepositoryProvider).messages(
          widget.chatId,
          userId: user?.id,
        );
      if (!mounted) return;
      setState(() {
        messages
          ..clear()
          ..addAll(loaded);
        loadError = null;
      });
      final unread = loaded.where((message) => !message.own).toList();
      if (unread.isNotEmpty) unawaited(_markIncoming(unread.last, delivered: false));
    } catch (error) {
      if (mounted) setState(() => loadError = error);
    } finally {
      if (mounted) setState(() => loadingMessages = false);
    }
  }

  Future<void> _connectSocket() async {
    final service = ref.read(chatSocketProvider);
    final socket = await service.connect();
    service.join(widget.chatId);

    socket.off('message:new');
    socket.on('message:new', (data) {
      if (data is! Map) return;
      final user = ref.read(authControllerProvider).user;
      final message = ChatMessage.fromJson(
        Map<String, dynamic>.from(data),
        currentUserId: user?.id,
      );
      if (message.chatId != widget.chatId) return;
      if (messages.any((item) => item.id == message.id)) return;
      if (!mounted) return;
      setState(() => messages.add(message));
      if (!message.own) {
        unawaited(_markIncoming(message));
      }
    });
    socket.off('typing:start');
    socket.on('typing:start', (data) {
      if (data is Map && data['chatId'] == widget.chatId && mounted) setState(() => someoneTyping = true);
    });
    socket.off('typing:stop');
    socket.on('typing:stop', (data) {
      if (data is Map && data['chatId'] == widget.chatId && mounted) setState(() => someoneTyping = false);
    });
  }

  Future<void> _markIncoming(ChatMessage message, {bool delivered = true}) async {
    try {
      final repository = ref.read(chatRepositoryProvider);
      if (delivered) await repository.markDelivered(message.id);
      await repository.markRead(message.id);
      ref.read(chatSocketProvider).markRead(widget.chatId, message.id);
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.toString())));
    }
  }

  void _typingChanged(String value) {
    final service = ref.read(chatSocketProvider);
    if (value.trim().isNotEmpty) service.typingStart(widget.chatId);
    typingTimer?.cancel();
    typingTimer = Timer(const Duration(milliseconds: 900), () => service.typingStop(widget.chatId));
  }

  Future<void> _send() async {
    final value = textController.text.trim();
    if (value.isEmpty || sending) return;
    textController.clear();
    setState(() => sending = true);
    try {
      final user = ref.read(authControllerProvider).user;
      final socketService = ref.read(chatSocketProvider);
      final message = socketService.socket?.connected == true
          ? ChatMessage.fromJson(
              await socketService.send(widget.chatId, {'type': 'TEXT', 'content': value}),
              currentUserId: user?.id,
            )
          : await ref.read(chatRepositoryProvider).send(widget.chatId, value, userId: user?.id);

    if (!messages.any((item) => item.id == message.id) && mounted) {
      setState(() => messages.add(message));
    }

      await Future<void>.delayed(const Duration(milliseconds: 60));
      if (scrollController.hasClients) await scrollController.animateTo(
        scrollController.position.maxScrollExtent,
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOut,
      );
    } catch (error) {
      textController.text = value;
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.toString())));
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            AppAvatar(name: widget.name, radius: 20),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.name,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  someoneTyping ? 'Typing…' : 'Online',
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.success,
                  ),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () {},
            icon: const Icon(Icons.call_outlined),
          ),
          IconButton(
            onPressed: () {},
            icon: const Icon(Icons.more_vert),
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: loadingMessages
                ? const Center(child: CircularProgressIndicator())
                : loadError != null
                    ? ErrorState(error: loadError!, retry: () { setState(() => loadingMessages = true); _load(); })
                    : messages.isEmpty
                        ? const EmptyState(icon: Icons.chat_bubble_outline, title: 'No messages yet', subtitle: 'Start the conversation.')
                        : ListView.builder(
              controller: scrollController,
              padding: const EdgeInsets.all(16),
              itemCount: messages.length,
              itemBuilder: (context, index) {
                final message = messages[index];
                return Align(
                  alignment: message.own
                      ? Alignment.centerRight
                      : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    constraints: BoxConstraints(
                      maxWidth: MediaQuery.sizeOf(context).width * .76,
                    ),
                    decoration: BoxDecoration(
                      color: message.own ? AppColors.purple : Colors.white,
                      borderRadius: BorderRadius.only(
                        topLeft: const Radius.circular(18),
                        topRight: const Radius.circular(18),
                        bottomLeft: Radius.circular(message.own ? 18 : 4),
                        bottomRight: Radius.circular(message.own ? 4 : 18),
                      ),
                    ),
                    child: Text(
                      message.content,
                      style: TextStyle(
                        color: message.own ? Colors.white : AppColors.text,
                        height: 1.4,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
              child: Row(
                children: [
                  IconButton(
                    onPressed: () {},
                    icon: const Icon(Icons.add_circle_outline),
                  ),
                  Expanded(
                    child: TextField(
                      controller: textController,
                      onChanged: _typingChanged,
                      onSubmitted: (_) => _send(),
                      decoration: const InputDecoration(
                        hintText: 'Message...',
                        contentPadding: EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 11,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: sending ? null : _send,
                    icon: sending ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.send_rounded),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
