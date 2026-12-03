import 'package:flutter_test/flutter_test.dart';
import 'package:tipenso/screens/chat_screen.dart';

void main() {
  test('reazioni e messaggi rapidi sono definiti', () {
    expect(reactions, isNotEmpty);
    expect(quickMessages, isNotEmpty);
  });
}
