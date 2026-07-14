import 'dart:async';
import 'dart:io';
import 'package:dio/dio.dart';
import '../config/app_config.dart';
import '../storage/token_storage.dart';

class ApiException implements Exception {
  final String message;
  final String? code;
  final int? statusCode;
  final dynamic details;
  const ApiException(this.message, {this.code, this.statusCode, this.details});
  @override
  String toString() => message;
}

class ApiClient {
  final TokenStorage storage;
  late final Dio dio;
  Completer<String?>? _refreshCompleter;
  void Function()? onSessionExpired;

  ApiClient(this.storage) {
    dio = Dio(BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      headers: {'Content-Type': 'application/json'},
    ));
    if (!const bool.fromEnvironment('dart.vm.product')) {
      dio.interceptors.add(LogInterceptor(
        requestHeader: false,
        requestBody: false,
        responseHeader: false,
        responseBody: false,
      ));
    }
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await storage.accessToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        final request = error.requestOptions;
        final is401 = error.response?.statusCode == 401;
        final retried = request.extra['retried'] == true;
        final isRefresh = request.path.contains('/auth/refresh');
        if (!is401 || retried || isRefresh) {
          handler.next(_normalize(error));
          return;
        }
        try {
          final token = await _refreshAccessToken();
          if (token == null) {
            await storage.clearTokens();
            onSessionExpired?.call();
            handler.next(_normalize(error));
            return;
          }
          request.extra['retried'] = true;
          request.headers['Authorization'] = 'Bearer $token';
          final response = await dio.fetch<dynamic>(request);
          handler.resolve(response);
        } catch (_) {
          await storage.clear();
          onSessionExpired?.call();
          handler.next(_normalize(error));
        }
      },
    ));
  }

  DioException _normalize(DioException error) {
    final data = error.response?.data;
    String message = _networkMessage(error);
    if (data is Map<String, dynamic>) {
      message = data['message']?.toString() ?? message;
      final errorBody = data['error'];
      if (errorBody is Map) {
        final details = errorBody['details'];
        final validation = details is List
            ? details
            : details is Map && details['details'] is List
                ? details['details'] as List
                : const [];
        if (validation.isNotEmpty) message = validation.first.toString();
      }
    }
    return error.copyWith(error: ApiException(
      message,
      statusCode: error.response?.statusCode,
      code: data is Map && data['error'] is Map ? (data['error'] as Map)['code']?.toString() : null,
      details: data,
    ));
  }

  String _networkMessage(DioException error) {
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.sendTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return 'The request timed out. Please try again.';
    }
    if (error.error is SocketException || error.type == DioExceptionType.connectionError) {
      return 'Unable to reach CampusOne. Check your connection and backend URL.';
    }
    return error.message ?? 'Something went wrong. Please try again.';
  }

  Future<String?> _refreshAccessToken() async {
    if (_refreshCompleter != null) return _refreshCompleter!.future;
    _refreshCompleter = Completer<String?>();
    try {
      final refresh = await storage.refreshToken();
      if (refresh == null || refresh.isEmpty) {
        _refreshCompleter!.complete(null);
        return null;
      }
      final refreshDio = Dio(BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 20),
        headers: {'Content-Type': 'application/json'},
      ));
      final response = await refreshDio.post('/auth/refresh', data: {'refreshToken': refresh});
      final payload = unwrap(response.data);
      final map = payload is Map<String, dynamic> ? payload : <String, dynamic>{};
      final tokens = map['tokens'] is Map<String, dynamic> ? map['tokens'] as Map<String, dynamic> : map;
      final access = tokens['accessToken']?.toString();
      final nextRefresh = tokens['refreshToken']?.toString() ?? refresh;
      if (access == null || access.isEmpty) {
        _refreshCompleter!.complete(null);
        return null;
      }
      await storage.saveTokens(access, nextRefresh);
      _refreshCompleter!.complete(access);
      return access;
    } catch (_) {
      await storage.clear();
      _refreshCompleter!.complete(null);
      onSessionExpired?.call();
      return null;
    } finally {
      _refreshCompleter = null;
    }
  }

  dynamic unwrap(dynamic body) {
    if (body is Map<String, dynamic> && body.containsKey('data')) return body['data'];
    return body;
  }

  List<dynamic> listFrom(dynamic body) {
    final value = unwrap(body);
    if (value is List) return value;
    if (value is Map<String, dynamic>) {
      for (final key in ['items', 'results', 'data']) {
        if (value[key] is List) return value[key] as List;
      }
    }
    return const [];
  }

  ApiPage<T> pageFrom<T>(dynamic body, T Function(Map<String, dynamic>) parser) {
    final value = unwrap(body);
    final map = value is Map<String, dynamic> ? value : <String, dynamic>{};
    final rawItems = map['items'] is List ? map['items'] as List : const [];
    final responseMeta = body is Map<String, dynamic> && body['meta'] is Map
        ? Map<String, dynamic>.from(body['meta'] as Map)
        : <String, dynamic>{};
    final nestedMeta = map['meta'] is Map
        ? Map<String, dynamic>.from(map['meta'] as Map)
        : <String, dynamic>{};
    return ApiPage(
      items: rawItems.whereType<Map>().map((item) => parser(Map<String, dynamic>.from(item))).toList(),
      nextCursor: (nestedMeta['nextCursor'] ?? responseMeta['nextCursor'] ?? map['nextCursor'])?.toString(),
    );
  }
}

class ApiPage<T> {
  final List<T> items;
  final String? nextCursor;
  const ApiPage({required this.items, this.nextCursor});
}
