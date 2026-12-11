import axios from 'axios';
import { http, HttpResponse } from 'msw';
import { server } from '@/mocks/server';
import { apiUrl } from '@/mocks/http';
import { getAccessToken, useSessionStore } from '@/services/session';
import { signInAs } from '@/test/session';
import { setupInterceptors } from './interceptors';

it.each([true, false])(
  'handles a delayed unauthorized response when the session changed is %s',
  async (changed) => {
    const client = axios.create();
    setupInterceptors(client);
    signInAs('Teacher');
    server.use(
      http.get(apiUrl('session-check'), () => {
        if (changed) signInAs('Parent');
        return new HttpResponse(null, { status: 401 });
      }),
    );
    await expect(client.get('session-check')).rejects.toMatchObject({ status: 401 });
    if (changed) expect(useSessionStore.getState().session?.user.role).toBe('Parent');
    else expect(getAccessToken()).toBeNull();
  },
);
