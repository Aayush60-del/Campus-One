import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../config/app_config.dart';
import '../storage/token_storage.dart';

class ChatSocketService {
  final TokenStorage storage;
  io.Socket? _socket;
  ChatSocketService(this.storage);

  io.Socket? get socket => _socket;

  Future<io.Socket> connect() async {
    final token = await storage.accessToken();
    _socket ??= io.io(
      '${AppConfig.socketBaseUrl}/chat',
      io.OptionBuilder()
          .setTransports(['websocket'])
          .disableAutoConnect()
          .setAuth({'token': token})
          .enableReconnection()
          .build(),
    );
    _socket!.auth = {'token': token};
    if (!_socket!.connected) _socket!.connect();
    return _socket!;
  }

  void join(String chatId) => _socket?.emit('chat:join', {'chatId': chatId});
  void leave(String chatId) => _socket?.emit('chat:leave', {'chatId': chatId});
  void typingStart(String chatId) => _socket?.emit('typing:start', {'chatId': chatId});
  void typingStop(String chatId) => _socket?.emit('typing:stop', {'chatId': chatId});
  void markRead(String chatId, String messageId) =>
      _socket?.emit('message:read', {'messageId': messageId});
  Future<Map<String, dynamic>> send(String chatId, Map<String, dynamic> message) async {
    final socket = _socket;
    if (socket == null || !socket.connected) throw StateError('Chat socket is not connected.');
    final completer = Completer<Map<String, dynamic>>();
    socket.emitWithAck('message:send', {'chatId': chatId, ...message}, ack: (data) {
      if (completer.isCompleted) return;
      if (data is Map) {
        completer.complete(Map<String, dynamic>.from(data));
      } else {
        completer.completeError(StateError('The chat server returned an invalid acknowledgement.'));
      }
    });
    return completer.future.timeout(const Duration(seconds: 15));
  }
  void on(String event, void Function(dynamic) listener) {
    _socket?.off(event, listener);
    _socket?.on(event, listener);
  }
  void off(String event, [void Function(dynamic)? listener]) =>
      listener == null ? _socket?.off(event) : _socket?.off(event, listener);

  void disconnect() {
    _socket?.dispose();
    _socket = null;
  }
}
