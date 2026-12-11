/**
 * The staff access terminal in front of the admin side ("behind the door").
 * Flow: email + password → 2FA code from Leeann's authenticator app (first time: scan the QR code) → ACCESS APPROVED.
 * A wrong password or code shows ACCESS DENIED and returns to sign-in with the email still filled in.
 *
 * This hides the admin screens. Anything private that gets stored later must also be locked in the
 * database (Supabase row-level security for aal2 sessions), because the site's code reaches every visitor.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { isPreview } from '../lib/site';
import { getRemember, setRemember, supabase } from './supabase';
import './terminal.css';

type Stage = 'boot' | 'login' | 'enroll' | 'code' | 'newpw' | 'done' | 'offline';
type Tone = '' | 'denied' | 'approved';
type Field = 'em' | 'pw' | 'code' | 'npw';

const KEYS: { t?: string; f?: string; label: string; sub?: string; cls?: string }[] = [
  { t: '1', label: '1' }, { t: '2abc', label: '2', sub: 'ABC' }, { t: '3def', label: '3', sub: 'DEF' }, { f: 'forgot', label: 'F1', sub: 'FORGOT', cls: 'fn' },
  { t: '4ghi', label: '4', sub: 'GHI' }, { t: '5jkl', label: '5', sub: 'JKL' }, { t: '6mno', label: '6', sub: 'MNO' }, { f: 'keep', label: 'F2', sub: 'REMEMBER', cls: 'fn' },
  { t: '7pqrs', label: '7', sub: 'PQRS' }, { t: '8tuv', label: '8', sub: 'TUV' }, { t: '9wxyz', label: '9', sub: 'WXYZ' }, { f: 'show', label: 'F3', sub: 'SHOW', cls: 'fn' },
  { t: '*@.', label: '*', sub: '@ .' }, { t: '0_-', label: '0', sub: '_ -' }, { t: '#', label: '#' }, { f: 'del', label: 'Del', sub: 'BACK', cls: 'fn' },
  { f: 'up', label: '▲', cls: 'fn' }, { f: 'down', label: '▼', cls: 'fn' }, { f: 'ok', label: 'OK', cls: 'ok' },
];

const FIELDS: Record<Stage, Field[]> = { boot: [], login: ['em', 'pw'], enroll: ['code'], code: ['code'], newpw: ['npw'], done: [], offline: [] };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AdminGate({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<Stage>(supabase ? 'boot' : 'offline');
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<Field, string>>({ em: '', pw: '', code: '', npw: '' });
  const [showPw, setShowPw] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: Tone } | null>(null);
  const [shown, setShown] = useState('');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<{ img: string; secret: string } | null>(null);
  const valsRef = useRef(vals);
  valsRef.current = vals;
  const factorId = useRef('');
  const recovering = useRef(false);
  const last = useRef<Field>('em');
  const inputs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const timer = useRef(0);
  const tap = useRef({ key: '', n: 0, t: 0 });

  /** Preview links only: show why the service said no, so problems can be fixed. Never on the live site. */
  const [err, setErr] = useState('');
  const note = useCallback((e: { code?: string; status?: number; message?: string }) => {
    if (isPreview) setErr(`ERR ${e.code ?? e.status ?? ''} ${e.message ?? ''}`.trim().slice(0, 90));
  }, []);

  const focus = useCallback((f: Field) => setTimeout(() => inputs.current[f]?.focus(), 0), []);

  /** A message types itself onto the LCD; after `ms` the screen goes back and `then` runs. */
  const say = useCallback((text: string, tone: Tone = '', ms = 0, then?: () => void) => {
    clearTimeout(timer.current);
    setMsg({ text, tone });
    if (ms) timer.current = window.setTimeout(() => { setMsg(null); then?.(); }, ms);
  }, []);
  useEffect(() => {
    if (!msg) return setShown('');
    if (reduceMotion()) return setShown(msg.text);
    let i = 0;
    setShown('');
    const id = setInterval(() => { setShown(msg.text.slice(0, ++i)); if (i >= msg.text.length) clearInterval(id); }, 45);
    return () => clearInterval(id);
  }, [msg]);

  const toLogin = useCallback(async () => {
    await supabase?.auth.signOut({ scope: 'local' });
    recovering.current = false;
    setQr(null);
    setVals((v) => ({ ...v, pw: '', code: '', npw: '' }));
    setStage('login');
    focus(valsRef.current.em ? 'pw' : 'em');
  }, [focus]);

  const denied = useCallback(() => say('ACCESS DENIED', 'denied', 2600, () => void toLogin()), [say, toLogin]);

  const approved = useCallback(() => {
    setStage('done');
    say('ACCESS APPROVED', 'approved', 1500, () => setOpen(true));
  }, [say]);

  /** After the password (or on return with a half-finished session): phone code, or set it up the first time. */
  const second = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) { note(error); return denied(); }
    const verified = data.totp.find((f) => f.status === 'verified');
    if (verified) {
      factorId.current = verified.id;
      setStage('code');
      return say('ENTER 2FA CODE', '', 1400, () => focus('code'));
    }
    for (const f of data.all) if (f.factor_type === 'totp' && f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    const en = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Cosmetic Chemist admin', issuer: 'Cosmetic Chemist Simulator' });
    if (en.error) { note(en.error); return denied(); }
    factorId.current = en.data.id;
    setQr({ img: en.data.totp.qr_code, secret: en.data.totp.secret });
    setStage('enroll');
    focus('code');
  }, [denied, focus, note, say]);

  // On load: already signed in on this device? Coming back from a reset-password email?
  useEffect(() => {
    if (!supabase) return;
    const sub = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        recovering.current = true;
        void second();
      }
    });
    void (async () => {
      const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (recovering.current) return;
      if (data?.currentLevel === 'aal2') return setOpen(true);
      const { data: s } = await supabase.auth.getSession();
      if (s.session) return void second();
      setStage('login');
      focus('em');
    })();
    return () => sub.data.subscription.unsubscribe();
  }, [focus, second]);

  const submit = async () => {
    if (!supabase || busy || msg) return;
    setBusy(true);
    try {
      setErr('');
      if (stage === 'login') {
        if (!vals.em.trim() || !vals.pw) return say('FILL IN BOTH', 'denied', 1800, () => focus(vals.em ? 'pw' : 'em'));
        const { error } = await supabase.auth.signInWithPassword({ email: vals.em.trim(), password: vals.pw });
        if (error) { note(error); return denied(); }
        return await second();
      }
      if (stage === 'enroll' || stage === 'code') {
        if (!/^\d{6}$/.test(vals.code)) return say('6 DIGITS PLEASE', 'denied', 1600, () => focus('code'));
        const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factorId.current, code: vals.code });
        if (error) {
          note(error);
          // While setting up, keep the same QR code: a new one would make the code in your phone app stale.
          if (stage === 'enroll') return say('ACCESS DENIED', 'denied', 2600, () => { setVals((v) => ({ ...v, code: '' })); focus('code'); });
          return denied();
        }
        setQr(null);
        if (recovering.current) {
          setStage('newpw');
          return say('ENTER NEW PASSWORD', '', 1600, () => focus('npw'));
        }
        return approved();
      }
      if (stage === 'newpw') {
        if (vals.npw.length < 10) return say('10+ CHARACTERS', 'denied', 1800, () => focus('npw'));
        const { error } = await supabase.auth.updateUser({ password: vals.npw });
        if (error) return say('TRY AGAIN', 'denied', 1800, () => focus('npw'));
        recovering.current = false;
        return approved();
      }
    } finally {
      setBusy(false);
    }
  };

  const press = async (k: (typeof KEYS)[number]) => {
    if (stage === 'done' || stage === 'boot' || stage === 'offline') return;
    const field = last.current;
    if (k.t) {
      const set = field === 'code' ? k.t[0] : k.t;
      const now = Date.now();
      const again = tap.current.key === k.t && now - tap.current.t < 900 && set.length > 1;
      tap.current = { key: k.t, n: again ? (tap.current.n + 1) % set.length : 0, t: now };
      setVals((v) => {
        let s = (again ? v[field].slice(0, -1) : v[field]) + set[tap.current.n];
        if (field === 'code') s = s.replace(/\D/g, '').slice(0, 6);
        return { ...v, [field]: s };
      });
      return focus(field);
    }
    tap.current.key = '';
    const order = FIELDS[stage];
    switch (k.f) {
      case 'ok':
        return void submit();
      case 'del':
        setVals((v) => ({ ...v, [field]: v[field].slice(0, -1) }));
        return focus(field);
      case 'up':
      case 'down': {
        const i = Math.max(0, order.indexOf(field));
        return focus(order[(i + (k.f === 'down' ? 1 : order.length - 1)) % order.length]);
      }
      case 'show':
        setShowPw((s) => !s);
        return focus(field);
      case 'keep': {
        const on = !getRemember();
        setRemember(on);
        return say(on ? 'REMEMBER ME: ON' : 'REMEMBER ME: OFF', '', 1600, () => focus(field));
      }
      case 'forgot': {
        if (stage !== 'login') return;
        const email = vals.em.trim();
        if (!email) return say('TYPE YOUR EMAIL', '', 2000, () => focus('em'));
        // Same answer whether or not the address has an account.
        await supabase?.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        return say('CHECK YOUR EMAIL', '', 2600, () => focus('pw'));
      }
    }
  };

  if (open)
    return (
      <>
        {children}
        {supabase && (
          <button className="ccs-lock" onClick={() => void supabase!.auth.signOut().then(() => location.reload())}>
            Lock
          </button>
        )}
      </>
    );

  const line = (f: Field, placeholder: string, type: 'text' | 'email' | 'password' | 'code', auto: string) => (
    <label className="line" key={f}>
      <input
        ref={(el) => { inputs.current[f] = el; }}
        type={type === 'password' ? (showPw ? 'text' : 'password') : type === 'code' ? 'text' : type}
        inputMode={type === 'code' ? 'numeric' : undefined}
        maxLength={type === 'code' ? 6 : undefined}
        autoComplete={auto}
        spellCheck={false}
        autoCapitalize="none"
        placeholder={placeholder}
        aria-label={placeholder.toLowerCase()}
        value={vals[f]}
        onFocus={() => { last.current = f; }}
        onChange={(e) => setVals((v) => ({ ...v, [f]: f === 'code' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value }))}
      />
    </label>
  );

  const mode = { boot: '// STARTING \\\\', login: '// SIGN IN \\\\', enroll: '// SET UP 2FA \\\\', code: '// 2FA \\\\', newpw: '// NEW PASSWORD \\\\', done: '// OPEN \\\\', offline: '// OFFLINE \\\\' }[stage];

  return (
    <div className={`ccs-term${busy ? ' busy' : ''}`}>
      <main className="scene">
        <div className="doorEdge" aria-hidden="true" />
        <div className="floor" aria-hidden="true" />
        <div className="unit">
          <div className="sign" role="heading" aria-level={1}>
            <span className="screw l" />
            <span className="screw r" />
            Staff access
          </div>
          <section className="term" aria-label="Staff access terminal">
            <span className="screw k1" /><span className="screw k2" /><span className="screw k3" /><span className="screw k4" />
            <div className="inner">
              <div className="bezel">
                <div className={`lcd${msg || stage === 'offline' || stage === 'boot' ? ' show' : ''}${msg?.tone ? ' ' + msg.tone : ''}`}>
                  <div className="top">
                    <span>{mode}</span>
                    <span className="lamps" aria-hidden="true">
                      <i className={`lamp g${stage === 'done' ? ' on' : ''}`} />
                      <i className={`lamp r${stage === 'done' ? '' : ' on'}`} />
                    </span>
                  </div>
                  <form noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
                    {stage === 'login' && (<>{line('em', 'ENTER USERNAME', 'email', 'username')}{line('pw', 'ENTER PASSWORD', 'password', 'current-password')}</>)}
                    {stage === 'enroll' && qr && (
                      <div className="qr">
                        <img src={qr.img} alt="QR code for your authenticator app" />
                        <p>SCAN WITH YOUR AUTHENTICATOR APP, THEN TYPE ITS CODE</p>
                      </div>
                    )}
                    {(stage === 'enroll' || stage === 'code') && line('code', 'ENTER 2FA CODE', 'code', 'one-time-code')}
                    {stage === 'newpw' && line('npw', 'ENTER NEW PASSWORD', 'password', 'new-password')}
                    <button hidden />
                  </form>
                  <div className="msg" role="status" aria-live="assertive">
                    {msg ? shown : stage === 'offline' ? 'OFFLINE' : stage === 'boot' ? 'STARTING…' : ''}
                  </div>
                </div>
              </div>
              {err && <p className="err" role="note">{err}</p>}
              <div className="keys">
                {KEYS.map((k) => (
                  <button
                    key={k.label}
                    type="button"
                    className={k.cls}
                    aria-label={k.label === '▲' ? 'Previous line' : k.label === '▼' ? 'Next line' : undefined}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => void press(k)}
                  >
                    {k.label}
                    {k.cls !== 'ok' && k.label !== '▲' && k.label !== '▼' && <small>{k.sub ?? ' '}</small>}
                  </button>
                ))}
              </div>
              <div className="base" aria-hidden="true"><span className="knob" /><span className="slot" /></div>
            </div>
          </section>
        </div>
        <a className="back" href="/">Back to the public page</a>
      </main>
    </div>
  );
}
