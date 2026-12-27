import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import db from '../firebase';

// 비밀번호만 넣으면 이 공용 계정으로 로그인한다. 비밀번호는 Firebase 콘솔에서 정하고 코드에 적지 않는다.
const SHARED_EMAIL = 'choir@jjch-choir-attendance.firebaseapp.com';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [useEmail, setUseEmail] = useState(false);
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

  const handleLogin = async (e) => {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({
      email: useEmail ? email.trim() : SHARED_EMAIL,
      password,
    });

    if (error) {
      setError(error.code === 'auth/too-many-requests'
        ? '시도가 너무 많습니다. 잠시 후 다시 시도하세요.'
        : useEmail ? '이메일 또는 비밀번호가 맞지 않습니다.' : '비밀번호가 맞지 않습니다.');
    } else {
      setError('');
      navigate('/attendance'); // 성공 시 Attendance 페이지로 이동
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <form onSubmit={handleLogin} className="w-full max-w-md bg-white shadow-md rounded-lg p-8">
        <h1 className="text-2xl font-bold text-center mb-6">전주교회 찬양대 출석 관리 시스템</h1>
        {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}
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
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">
            비밀번호
          </label>
          <input
            id="password"
            type="password"
            inputMode={useEmail ? undefined : 'none'} // 키패드를 쓸 때는 휴대폰 자판을 띄우지 않는다
            autoComplete="current-password"
            placeholder="비밀번호를 입력하세요"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-gray-700 focus:outline-none focus:ring focus:ring-blue-300"
          />
        </div>
        {!useEmail && <div className="grid grid-cols-3 gap-2 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '전체 지움', '0', '⌫'].map((k) => (
            <button
              key={k}
              type="button"
              aria-label={k === '⌫' ? '한 글자 지움' : k}
              onClick={() => {
                setError('');
                setPassword((p) => (k === '⌫' ? p.slice(0, -1) : k === '전체 지움' ? '' : p + k));
              }}
              className={`h-14 rounded-lg border bg-gray-50 text-gray-700 hover:bg-gray-100 active:bg-gray-200 select-none touch-manipulation ${k === '전체 지움' ? 'text-sm' : 'text-2xl font-semibold'}`}
            >
              {k}
            </button>
          ))}
        </div>}
        <button
          type="submit"
          className="w-full bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring focus:ring-blue-300"
        >
          로그인
        </button>
        <button
          type="button"
          onClick={() => { setUseEmail(!useEmail); setPassword(''); setError(''); }}
          className="w-full mt-4 text-sm text-gray-500 hover:text-gray-700"
        >
          {useEmail ? '비밀번호만으로 로그인' : '이메일로 로그인'}
        </button>
      </form>
    </div>
  );
}

export default LoginPage;
