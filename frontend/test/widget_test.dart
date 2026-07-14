import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:campusone_flutter/app/campus_one_app.dart';

void main() {
  testWidgets('CampusOne welcome screen renders', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: CampusOneApp()));
    await tester.pumpAndSettle();
    expect(find.text('One Campus. One App.'), findsOneWidget);
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
