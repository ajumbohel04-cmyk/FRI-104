"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, null);

  return (
    <main className="min-h-screen flex w-full">
      {/* Left Column: Imagery (Hidden on Mobile) */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative bg-surface-container-high overflow-hidden bg-cover bg-center" 
        style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuB5K8u5PwqbVcer0tm3pdEfz91CUH2wAPhn4-aXQPsY8JAV4XfAjkVHXgeDjk5NWqW0R8oboDAJiwBg0TnpQG40AWnSRKxGC7dvKtN8M9bUA_O7ztUIf2NRgdym8J0j-acubBemyJ2ilbnBfY2RrVXbGOJKx3sIwvvdMQcSfOB_RSLol9pPc37yfTKsHCKKiiegD-D3E508myJIhVQM8nr-VYINwEdjrP4hYW_GCa1iRjYfPIilbaGCoTtrQ4T7lIToCYEdYyJzap_o')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/80 to-surface-tint/90 mix-blend-multiply"></div>
        <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
          <span className="material-symbols-outlined" style={{ fontSize: "24vw" }}>assessment</span>
        </div>
      </div>
      
      {/* Right Column: Login Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24 bg-gradient-to-br from-surface to-surface-container-low">
        <div className="w-full max-w-[480px] bg-surface-card rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.05)] border border-border-subtle p-8 sm:p-12 flex flex-col gap-stack-lg relative overflow-hidden z-10">
          
          {/* Header / Brand */}
          <div className="flex flex-col gap-stack-sm items-start mb-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-on-primary">
                <span className="material-symbols-outlined text-[20px]">bolt</span>
              </div>
              <span className="font-headline-md text-headline-md text-primary tracking-tight">PT Energi Nusantara</span>
            </div>
            <h1 className="font-headline-sm text-headline-sm text-on-surface leading-tight">
              Sistem Penilaian 360° Core Values AKHLAK
            </h1>
            <p className="font-body-md text-body-md text-secondary mt-1">
              Silakan masuk ke akun Anda
            </p>
          </div>
          
          {/* Form */}
          <form className="flex flex-col gap-stack-md" action={formAction}>
            {state?.error && (
              <div className="bg-error-container text-on-error-container p-3 rounded-lg font-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {state.error}
              </div>
            )}
            
            {/* Username Field */}
            <div className="flex flex-col gap-2">
              <label className="font-label-sm text-label-sm text-on-surface-variant" htmlFor="username">Username / NIK</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-secondary pointer-events-none">person</span>
                <input 
                  className="w-full pl-10 pr-4 py-3 bg-surface border border-border-subtle rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-status-pending" 
                  id="username" 
                  name="username" 
                  placeholder="Masukkan NIK atau Email" 
                  type="text"
                  required
                />
              </div>
            </div>
            
            {/* Password Field */}
            <div className="flex flex-col gap-2">
              <label className="font-label-sm text-label-sm text-on-surface-variant" htmlFor="password">Password</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-secondary pointer-events-none">lock</span>
                <input 
                  className="w-full pl-10 pr-10 py-3 bg-surface border border-border-subtle rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-status-pending" 
                  id="password" 
                  name="password" 
                  placeholder="••••••••" 
                  type="password"
                  required
                />
                <button className="absolute right-3 text-secondary hover:text-primary transition-colors focus:outline-none" type="button">
                  <span className="material-symbols-outlined">visibility</span>
                </button>
              </div>
            </div>
            
            {/* Options */}
            <div className="flex items-center justify-between mt-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input className="w-4 h-4 rounded border-border-subtle text-primary focus:ring-primary focus:ring-offset-surface-card transition-colors" type="checkbox"/>
                <span className="font-body-sm text-body-sm text-secondary group-hover:text-on-surface transition-colors">Ingat saya</span>
              </label>
              <a className="font-label-sm text-label-sm text-primary hover:text-primary-container hover:underline transition-all" href="#">Lupa Password?</a>
            </div>
            
            {/* Action */}
            <button 
              className="mt-4 w-full bg-primary text-on-primary font-label-md text-label-md py-3.5 rounded-lg hover:bg-primary-container active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed" 
              type="submit"
              disabled={isPending}
            >
              <span>{isPending ? 'Memproses...' : 'Login'}</span>
              {!isPending && <span className="material-symbols-outlined text-[18px]">login</span>}
            </button>
          </form>
          
          {/* Footer / Help */}
          <div className="mt-8 pt-6 border-t border-border-subtle text-center">
            <p className="font-body-sm text-body-sm text-secondary">
              Butuh bantuan? <a className="text-primary font-label-sm hover:underline" href="#">Hubungi HRD Support</a>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
