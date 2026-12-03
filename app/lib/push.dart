import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';

import 'main.dart';

/// Registra il telefono per le notifiche e salva il token nel profilo.
class Push {
  static Future<void> init(BuildContext context) async {
    final fcm = FirebaseMessaging.instance;
    final messenger = ScaffoldMessenger.maybeOf(context);

    await fcm.requestPermission(alert: true, badge: true, sound: true);

    // Il backend invia con il token FCM classico (campo "token" dell'API HTTP v1),
    // ancora supportato anche se il plugin ora consiglia register()/onRegistered.
    // ignore: deprecated_member_use
    final token = await fcm.getToken();
    if (token != null) await _saveToken(token);
    // ignore: deprecated_member_use
    fcm.onTokenRefresh.listen(_saveToken);

    // Con l'app aperta Android non mostra la notifica: un piccolo avviso in-app.
    FirebaseMessaging.onMessage.listen((msg) {
      final n = msg.notification;
      if (n == null) return;
      messenger?.showSnackBar(SnackBar(content: Text('${n.title ?? ''}\n${n.body ?? ''}')));
    });
  }

  static Future<void> _saveToken(String token) async {
    await db.from('profiles').update({'fcm_token': token}).eq('id', db.auth.currentUser!.id);
  }
}
