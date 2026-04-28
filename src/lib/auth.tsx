import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  tenant: any | null;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true, tenant: null });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [tenant, setTenant] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubTenant: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setUser(user);
      
      if (user) {
        // Listen to profile
        unsubProfile = onSnapshot(doc(db, 'users', user.uid), (profileDoc) => {
          if (profileDoc.exists()) {
            const pData = profileDoc.data();
            setProfile(pData);
            
            // Listen to tenant if tenantId changed or not yet listening
            if (pData.tenantId) {
              if (unsubTenant) unsubTenant();
              unsubTenant = onSnapshot(doc(db, 'tenants', pData.tenantId), (tenantDoc) => {
                if (tenantDoc.exists()) setTenant({ id: tenantDoc.id, ...tenantDoc.data() });
              });
            }
          }
          setLoading(false);
        }, (err) => {
          console.error("Profile listen error:", err);
          setLoading(false);
        });
      } else {
        setProfile(null);
        setTenant(null);
        if (unsubProfile) unsubProfile();
        if (unsubTenant) unsubTenant();
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubTenant) unsubTenant();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, tenant }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
