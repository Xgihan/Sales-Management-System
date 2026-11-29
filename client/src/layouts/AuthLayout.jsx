import { Outlet } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import './AuthLayout.css';

const AuthLayout = ({ children }) => {
  return (
    <div className="auth-layout">
      <div className="auth-layout-bg-shapes" aria-hidden="true">
        <span className="auth-shape auth-shape-1" />
        <span className="auth-shape auth-shape-2" />
      </div>

      <div className="auth-container">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <ShoppingCart size={28} strokeWidth={2.2} />
          </div>
          <div className="auth-brand-text">
            <h1 className="auth-brand-title">Sales Pro</h1>
            <p className="auth-brand-subtitle">Sales &amp; Inventory Management System</p>
          </div>
        </div>

        <div className="auth-card">
          {children || <Outlet />}
        </div>

        <p className="auth-footer">
          &copy; {new Date().getFullYear()} Sales Pro. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default AuthLayout;
