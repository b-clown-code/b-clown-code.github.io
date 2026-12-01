// Port of v10base.sft.ChatSession (template A_angle). EOS id 0.
export const EOS_ID = 0;
export const TEMPLATE_A = { name: 'A_angle', user: '>>\n', assistant: '<<\n', system: '@@\n', sep: '\n' };

export class ChatSession {
  constructor(tok, { system = null, tpl = TEMPLATE_A } = {}) {
    this.tok = tok; this.system = system; this.tpl = tpl;
    this.historyIds = []; this.turns = []; this.pending = null;
  }

  // ids to feed the model for the next assistant turn: history + ctx chunk ending in the assistant marker
  prompt(userText) {
    if (!userText.trim()) throw new Error('empty user turn');
    if (this.turns.length && this.turns[this.turns.length - 1].role === 'user') throw new Error('previous user turn has no reply yet');
    const t = this.tpl;
    const pre = this.system && !this.turns.length ? t.system + this.system + t.sep : '';
    this.turns.push({ role: 'user', text: userText });
    this.pending = this.tok.encode(pre + t.user + userText + t.sep + t.assistant);
    return this.historyIds.concat(this.pending);
  }

  // cut at first EOS; the reply ids + EOS join the history (also when max_new hit without EOS)
  accept(generatedIds) {
    if (!this.turns.length || this.turns[this.turns.length - 1].role !== 'user') throw new Error('accept() without a pending prompt');
    const g = Array.from(generatedIds);
    const stopped = g.includes(EOS_ID);
    const body = stopped ? g.slice(0, g.indexOf(EOS_ID)) : g;
    const text = body.length ? this.tok.decode(body, false) : '';
    this.historyIds = this.historyIds.concat(this.pending, body, [EOS_ID]);
    this.turns.push({ role: 'assistant', text });
    return { text, stopped };
  }
}
