import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'push.dart';
import 'screens/chat_screen.dart';
import 'screens/name_screen.dart';
import 'screens/pair_screen.dart';

// Passati con --dart-define (vedi README).
const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const supabaseKey = String.fromEnvironment('SUPABASE_PUBLISHABLE_KEY');

SupabaseClient get db => Supabase.instance.client;

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();
  await Supabase.initialize(url: supabaseUrl, publishableKey: supabaseKey);
  if (db.auth.currentSession == null) {
    await db.auth.signInAnonymously();
  }
  runApp(const TiPensoApp());
}

class TiPensoApp extends StatelessWidget {
  const TiPensoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'tiPenso',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.pink),
        useMaterial3: true,
      ),
      home: const Home(),
    );
  }
}

/// Decide quale schermata mostrare guardando il profilo dell'utente.
class Home extends StatefulWidget {
  const Home({super.key});

  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  late final Stream<List<Map<String, dynamic>>> _profile = db
      .from('profiles')
      .stream(primaryKey: ['id'])
      .eq('id', db.auth.currentUser!.id);

  bool _pushReady = false;

  @override
  Widget build(BuildContext context) {
    return StreamBuilder(
      stream: _profile,
      builder: (context, snap) {
        if (!snap.hasData) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        final rows = snap.data!;
        if (rows.isEmpty) return const NameScreen();

        if (!_pushReady) {
          _pushReady = true;
          Push.init(context);
        }

        final profile = rows.first;
        if (profile['couple_id'] == null) return PairScreen(name: profile['name']);
        return ChatScreen(coupleId: profile['couple_id']);
      },
    );
  }
}
