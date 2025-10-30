'use client';

import React from 'react';

export default function ClientLogger({ user }: { user: any }) {
  React.useEffect(() => {
    console.log('User (client):', user);
  }, [user]);

  return null;
}
