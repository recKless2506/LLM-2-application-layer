import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setUserName } from '../store/translatorSlice.js';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    dispatch(setUserName(trimmed));
    navigate('/translator');
  };

  return (
    <div className="page page--login">
      <div className="login-card">
        <h1 className="title title--login">LLM TRANSLATOR</h1>
        <p className="login-subtitle">Введите имя для входа в переводчик</p>
        <form className="login-form" onSubmit={handleSubmit}>
          <input
            className="login-input"
            type="text"
            placeholder="Ваше имя"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={64}
            autoFocus
          />
          <button className="btn btn--primary" type="submit">
            Войти
          </button>
        </form>
      </div>
    </div>
  );
}
