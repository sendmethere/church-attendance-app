import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import db from '../firebase';

// 비밀번호만 넣으면 이 공용 계정으로 로그인한다. 비밀번호는 Firebase 콘솔에서 정하고 코드에 적지 않는다.
const SHARED_EMAIL = 'choir@jjch-choir-attendance.firebaseapp.com';
const PIN_LENGTH = 6; // 공용 비밀번호 자릿수. Firebase 콘솔의 비밀번호도 숫자 6자리여야 한다
// ponytail: 사용자가 체크한 브라우저에만 평문으로 저장한다. 공용 기기에서는 체크하지 않는 것이 전제다
const SAVED_PIN_KEY = 'savedPin';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(() => localStorage.getItem(SAVED_PIN_KEY) || '');
  const [savePin, setSavePin] = useState(() => localStorage.getItem(SAVED_PIN_KEY) !== null);
  const [error, setError] = useState('');
  const [useEmail, setUseEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // 현재 로그인된 세션 확인
    const checkSession = async () => {
      const { data: { session } } = await db.auth.getSession();
      if (session) {
        navigate('/attendance');
      }
    };
    
    checkSession();
  }, [navigate]);

  const login = async (password) => {
    setBusy(true);
    setError('');
    const { error } = await db.auth.signInWithPassword({
      email: useEmail ? email.trim() : SHARED_EMAIL,
      password,
    });
    setBusy(false);

    if (error) {
      setError(error.code === 'auth/too-many-requests'
        ? '시도가 너무 많습니다. 잠시 후 다시 시도하세요.'
        : error.code === 'auth/network-request-failed' ? '인터넷 연결을 확인하세요.'
        : useEmail ? '이메일 또는 비밀번호가 맞지 않습니다.' : '비밀번호가 맞지 않습니다.');
      // 비밀번호가 틀린 경우에만 비운다. 인터넷 오류 등은 그대로 두어 다시 시도할 수 있게 한다
      if (!useEmail && !['auth/too-many-requests', 'auth/network-request-failed'].includes(error.code)) {
        setPassword('');
        localStorage.removeItem(SAVED_PIN_KEY);
      }
    } else {
      if (!useEmail && savePin) localStorage.setItem(SAVED_PIN_KEY, password);
      navigate('/attendance'); // 성공 시 Attendance 페이지로 이동
    }
  };

  // 6자리가 차면 바로 로그인한다. 저장된 비밀번호로 채워진 경우는 로그아웃이 무의미해지지 않게 버튼을 눌러야 한다
  const enterPin = (value) => {
    if (busy) return;
    const pin = value.replace(/\D/g, '').slice(0, PIN_LENGTH);
    setError('');
    setPassword(pin);
    if (pin.length === PIN_LENGTH) login(pin);
  };

  // 이미 6자리가 차 있으면(저장된 비밀번호) 새로 입력을 시작한다
  const addDigit = (digit) => enterPin(password.length === PIN_LENGTH ? digit : password + digit);

  // 칸을 눌러도 자동완성 목록이 뜨지 않게 입력창에 포커스를 주지 않고, 키보드와 붙여넣기를 창에서 직접 받는다
  useEffect(() => {
    if (useEmail) return;
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) addDigit(e.key);
      else if (e.key === 'Backspace') enterPin(password.slice(0, -1));
      else if (e.key === 'Enter' && e.target === document.body && !busy && password.length === PIN_LENGTH) login(password);
    };
    const onPaste = (e) => enterPin(e.clipboardData.getData('text'));
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  });

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <form onSubmit={(e) => { e.preventDefault(); if (!busy && (useEmail || password.length === PIN_LENGTH)) login(password); }} className="w-full max-w-md bg-white shadow-md rounded-lg p-8">
        <h1 className="text-2xl font-bold text-center mb-6">전주교회 찬양대 출석 관리 시스템</h1>
        <p role="alert" className="min-h-[20px] text-red-500 text-sm text-center mb-4">{error}</p>
        {useEmail && <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
            이메일 주소
          </label>
          <input
            id="email"
            type="email"
            placeholder="이메일 주소를 입력하세요"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-gray-700 focus:outline-none focus:ring focus:ring-blue-300"
          />
        </div>}
        <div className="mb-6">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor={useEmail ? 'password' : undefined}>
            비밀번호
          </label>
          {useEmail ? (
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="비밀번호를 입력하세요"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-gray-700 focus:outline-none focus:ring focus:ring-blue-300"
            />
          ) : (
            // 칸은 보여 주기만 한다. 숨은 입력창은 접속할 때 브라우저가 저장된 비밀번호를 채우는 용도다
            <div role="img" aria-label={`비밀번호 ${PIN_LENGTH}자리 중 ${password.length}자리 입력됨`} className={`relative grid grid-cols-6 gap-2 ${busy ? 'opacity-50' : ''}`}>
              {Array.from({ length: PIN_LENGTH }, (_, i) => (
                <div
                  key={i}
                  aria-hidden="true"
                  className={`h-14 flex items-center justify-center rounded-lg border-2 bg-white text-2xl text-gray-800 ${
                    error ? 'border-red-400' : i === password.length ? 'border-blue-500' : 'border-gray-300'
                  }`}
                >
                  {i < password.length ? '●' : ''}
                </div>
              ))}
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                tabIndex={-1}
                aria-hidden="true"
                value={password}
                onChange={(e) => { if (!busy && /^\d+$/.test(e.target.value) && e.target.value.length === PIN_LENGTH) setPassword(e.target.value); }}
                className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
              />
            </div>
          )}
        </div>
        {!useEmail && <div className="grid grid-cols-3 gap-2 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '전체 지움', '0', '⌫'].map((k) => (
            <button
              key={k}
              type="button"
              aria-label={k === '⌫' ? '한 글자 지움' : k}
              disabled={busy}
              onClick={() => (k === '⌫' ? enterPin(password.slice(0, -1)) : k === '전체 지움' ? enterPin('') : addDigit(k))}
              className={`h-14 rounded-lg border bg-gray-50 text-gray-700 hover:bg-gray-100 active:bg-gray-200 select-none touch-manipulation ${k === '전체 지움' ? 'text-sm' : 'text-2xl font-semibold'}`}
            >
              {k}
            </button>
          ))}
        </div>}
        {!useEmail && <label className="flex items-center justify-center gap-2 mb-4 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={savePin}
            disabled={busy}
            onChange={(e) => {
              setSavePin(e.target.checked);
              if (!e.target.checked) localStorage.removeItem(SAVED_PIN_KEY);
            }}
            className="h-4 w-4"
          />
          이 브라우저에 비밀번호 저장
        </label>}
        {useEmail || (password.length === PIN_LENGTH && !busy) ? (
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring focus:ring-blue-300"
          >
            로그인
          </button>
        ) : (
          <p role="status" className="h-10 leading-10 text-sm text-center text-gray-500">{busy ? '확인 중...' : ''}</p>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => { setUseEmail(!useEmail); setPassword(useEmail ? localStorage.getItem(SAVED_PIN_KEY) || '' : ''); setError(''); }}
          className="w-full mt-4 text-sm text-gray-500 hover:text-gray-700"
        >
          {useEmail ? '비밀번호만으로 로그인' : '이메일로 로그인'}
        </button>
      </form>
    </div>
  );
}

export default LoginPage;
