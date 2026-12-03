import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../main.dart';

const reactions = ['❤️', '😘', '🥰', '😂', '🤗'];

const quickMessages = [
  'Ti penso 💭',
  'Mi manchi 🥺',
  'Buongiorno amore ☀️',
  'Buonanotte 🌙',
  'Sei speciale ✨',
  'Un abbraccio forte 🤗',
];

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.coupleId});

  final String coupleId;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _me = db.auth.currentUser!.id;
  final _input = TextEditingController();

  late final _members =
      db.from('profiles').stream(primaryKey: ['id']).eq('couple_id', widget.coupleId);
  late final _messages = db
      .from('messages')
      .stream(primaryKey: ['id'])
      .eq('couple_id', widget.coupleId)
      .order('created_at', ascending: false)
      .limit(200);

  Future<void> _call(Future<void> Function() action) async {
    try {
      await action();
    } on PostgrestException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _send(String text) => _call(() async {
        if (text.trim().isEmpty) return;
        await db.rpc('send_message', params: {'p_body': text});
        _input.clear();
      });

  Future<void> _react(String id, String r) =>
      _call(() => db.rpc('react', params: {'p_message_id': id, 'p_reaction': r}));

  Future<void> _leave() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Scollegarsi?'),
        content: const Text('Non riceverai più messaggi da questa persona.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Annulla')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Scollega')),
        ],
      ),
    );
    if (ok == true) await _call(() => db.rpc('leave_couple'));
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder(
      stream: _members,
      builder: (context, snap) {
        final members = snap.data ?? [];
        final partner = members.where((p) => p['id'] != _me).firstOrNull;
        return Scaffold(
          appBar: AppBar(
            title: Text(partner == null ? 'tiPenso' : partner['name']),
            actions: [IconButton(onPressed: _leave, icon: const Icon(Icons.link_off))],
          ),
          body: !snap.hasData
              ? const Center(child: CircularProgressIndicator())
              : partner == null
                  ? _WaitingForPartner(coupleId: widget.coupleId)
                  : _chat(),
        );
      },
    );
  }

  Widget _chat() {
    return Column(
      children: [
        Expanded(
          child: StreamBuilder(
            stream: _messages,
            builder: (context, snap) {
              final msgs = snap.data ?? [];
              if (msgs.isEmpty) {
                return const Center(child: Text('Manda il primo pensiero 💌'));
              }
              return ListView.builder(
                reverse: true,
                padding: const EdgeInsets.all(12),
                itemCount: msgs.length,
                itemBuilder: (_, i) => _bubble(msgs[i]),
              );
            },
          ),
        ),
        SizedBox(
          height: 48,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 8),
            children: [
              for (final q in quickMessages)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: ActionChip(label: Text(q), onPressed: () => _send(q)),
                ),
            ],
          ),
        ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 8, 8),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _input,
                    maxLength: 500,
                    minLines: 1,
                    maxLines: 4,
                    decoration: const InputDecoration(
                      hintText: 'Scrivi qualcosa di carino…',
                      border: OutlineInputBorder(),
                      counterText: '',
                      isDense: true,
                    ),
                  ),
                ),
                IconButton.filled(onPressed: () => _send(_input.text), icon: const Icon(Icons.send)),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _bubble(Map<String, dynamic> m) {
    final mine = m['sender_id'] == _me;
    final reaction = m['reaction'] as String?;
    final scheme = Theme.of(context).colorScheme;

    Widget footer;
    if (reaction != null) {
      footer = Text(reaction, style: const TextStyle(fontSize: 22));
    } else if (mine) {
      final n = m['notify_count'] as int;
      footer = Text(
        n == 0 ? 'invio…' : 'in attesa di reazione · notificato $n ${n == 1 ? 'volta' : 'volte'}',
        style: Theme.of(context).textTheme.bodySmall,
      );
    } else {
      footer = Wrap(
        spacing: 4,
        children: [
          for (final r in reactions)
            InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: () => _react(m['id'], r),
              child: Padding(
                padding: const EdgeInsets.all(4),
                child: Text(r, style: const TextStyle(fontSize: 24)),
              ),
            ),
        ],
      );
    }

    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        constraints: const BoxConstraints(maxWidth: 300),
        margin: const EdgeInsets.symmetric(vertical: 6),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: mine ? scheme.primaryContainer : scheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Column(
          crossAxisAlignment: mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
          children: [
            Text(m['body'], style: const TextStyle(fontSize: 16)),
            const SizedBox(height: 6),
            footer,
          ],
        ),
      ),
    );
  }
}

/// Mostrata a chi ha creato il codice finché l'altro telefono non si collega.
class _WaitingForPartner extends StatelessWidget {
  const _WaitingForPartner({required this.coupleId});

  final String coupleId;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return FutureBuilder(
      future: db.from('couples').select('code').eq('id', coupleId).single(),
      builder: (context, snap) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('Inserisci questo codice sull\'altro telefono',
                    textAlign: TextAlign.center, style: text.titleMedium),
                const SizedBox(height: 24),
                SelectableText(
                  snap.data?['code'] ?? '······',
                  style: text.displayMedium?.copyWith(letterSpacing: 10, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 24),
                const CircularProgressIndicator(),
                const SizedBox(height: 12),
                const Text('In attesa che si colleghi…'),
              ],
            ),
          ),
        );
      },
    );
  }
}
