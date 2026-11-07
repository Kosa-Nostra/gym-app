import React from 'react';
import { Dumbbell } from 'lucide-react';
import { RegisterForm } from '../components/auth/RegisterForm';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';

export const RegisterPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white mx-auto shadow-xl shadow-indigo-600/30">
          <Dumbbell className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-black text-white tracking-tight uppercase">Регистрация атлета</h2>
        <p className="text-xs text-slate-400">
          Настройте свои параметры авторегуляции (k-фактор, шаг весов)
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
};

