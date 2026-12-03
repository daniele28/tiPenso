import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../main.dart';

/// Collega i due telefoni: uno genera il codice, l'altro lo inserisce.
class PairScreen extends StatefulWidget {
  const PairScreen({super.key, required this.name});

  final String name;

  @override
  State<PairScreen> createState() => _PairScreenState();
}

class _PairScreenState extends State<PairScreen> {
  final _code = TextEditingController();
  bool _busy = false;

  Future<void> _run(Future<void> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
    } on PostgrestException catch (e) {
      _error(e.message);
    } catch (e) {
      _error('$e');
    }
    if (mounted) setState(() => _busy = false);
  }

  void _error(String msg) {
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  // Dopo create/join il profilo cambia e Home passa da sola alla chat.
  Future<void> _create() => _run(() => db.rpc('create_couple'));

  Future<void> _join() => _run(() async {
        final code = _code.text.trim();
        if (code.isEmpty) return;
        await db.rpc('join_couple', params: {'p_code': code});
      });

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: Text('Ciao ${widget.name}!')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Text('Collega il telefono dell\'altra persona', style: text.titleLarge),
          const SizedBox(height: 24),
          Text('Sei il primo? Crea un codice e passalo all\'altro telefono.', style: text.bodyLarge),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: _busy ? null : _create,
            icon: const Icon(Icons.favorite),
            label: const Text('Crea codice'),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 32),
            child: Row(children: [
              Expanded(child: Divider()),
              Padding(padding: EdgeInsets.symmetric(horizontal: 12), child: Text('oppure')),
              Expanded(child: Divider()),
            ]),
          ),
          Text('Hai ricevuto un codice? Inseriscilo qui.', style: text.bodyLarge),
          const SizedBox(height: 12),
          TextField(
            controller: _code,
            textCapitalization: TextCapitalization.characters,
            maxLength: 6,
            textAlign: TextAlign.center,
            style: text.headlineMedium?.copyWith(letterSpacing: 8),
            decoration: const InputDecoration(border: OutlineInputBorder(), counterText: ''),
            onSubmitted: (_) => _join(),
          ),
          const SizedBox(height: 12),
          OutlinedButton(onPressed: _busy ? null : _join, child: const Text('Collegati')),
        ],
      ),
    );
  }
}
