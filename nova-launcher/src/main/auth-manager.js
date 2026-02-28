const { BrowserWindow } = require('electron');
const https = require('https');
const http = require('http');
const url = require('url');
const crypto = require('crypto');

// Microsoft OAuth App - you need to register at https://portal.azure.com
// For development, use the community client ID or register your own
const CLIENT_ID = '00000000402b5328'; // Xbox Live / Minecraft community client ID
const REDIRECT_URI = 'https://login.microsoftonline.com/common/oauth2/nativeclient';
const SCOPE = 'XboxLive.signin offline_access';

class AuthManager {
  constructor(settingsManager) {
    this.settingsManager = settingsManager;
    this.profile = settingsManager.get('profile') || null;
    this.tokens = settingsManager.get('tokens') || null;
  }

  async login(parentWindow) {
    try {
      const microsoftToken = await this.getMicrosoftToken(parentWindow);
      const xboxToken = await this.authenticateXboxLive(microsoftToken);
      const xstsToken = await this.authenticateXSTS(xboxToken.token);
      const minecraftToken = await this.authenticateMinecraft(xstsToken.token, xstsToken.uhs);
      const profile = await this.getMinecraftProfile(minecraftToken);

      const authData = {
        microsoftToken,
        xboxToken,
        xstsToken,
        minecraftToken,
        profile,
        loginTime: Date.now(),
      };

      this.profile = profile;
      this.tokens = authData;
      this.settingsManager.set('profile', profile);
      this.settingsManager.set('tokens', authData);

      return { success: true, profile };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  }

  async getMicrosoftToken(parentWindow) {
    return new Promise((resolve, reject) => {
      const authWindow = new BrowserWindow({
        width: 520,
        height: 620,
        parent: parentWindow,
        modal: true,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
        },
      });

      const authUrl = `https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize?` +
        `client_id=${CLIENT_ID}` +
        `&response_type=code` +
        `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
        `&scope=${encodeURIComponent(SCOPE)}` +
        `&prompt=select_account`;

      authWindow.loadURL(authUrl);

      authWindow.webContents.on('will-redirect', async (event, redirectUrl) => {
        if (redirectUrl.startsWith(REDIRECT_URI)) {
          event.preventDefault();
          const parsedUrl = new url.URL(redirectUrl);
          const code = parsedUrl.searchParams.get('code');
          const error = parsedUrl.searchParams.get('error');

          authWindow.close();

          if (error) {
            reject(new Error(error));
            return;
          }

          if (code) {
            try {
              const token = await this.exchangeCodeForToken(code);
              resolve(token);
            } catch (e) {
              reject(e);
            }
          }
        }
      });

      authWindow.on('closed', () => {
        reject(new Error('Authentication window was closed'));
      });
    });
  }

  async exchangeCodeForToken(code) {
    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      code,
      grant_type: 'authorization_code',
      redirect_uri: REDIRECT_URI,
      scope: SCOPE,
    });

    const response = await fetch('https://login.microsoftonline.com/consumers/oauth2/v2.0/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) throw new Error('Failed to exchange code for token');
    return await response.json();
  }

  async authenticateXboxLive(microsoftToken) {
    const response = await fetch('https://user.auth.xboxlive.com/user/authenticate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        Properties: {
          AuthMethod: 'RPS',
          SiteName: 'user.auth.xboxlive.com',
          RpsTicket: `d=${microsoftToken.access_token}`,
        },
        RelyingParty: 'http://auth.xboxlive.com',
        TokenType: 'JWT',
      }),
    });

    if (!response.ok) throw new Error('Xbox Live authentication failed');
    const data = await response.json();
    return {
      token: data.Token,
      uhs: data.DisplayClaims.xui[0].uhs,
    };
  }

  async authenticateXSTS(xboxToken) {
    const response = await fetch('https://xsts.auth.xboxlive.com/xsts/authorize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        Properties: {
          SandboxId: 'RETAIL',
          UserTokens: [xboxToken],
        },
        RelyingParty: 'rp://api.minecraftservices.com/',
        TokenType: 'JWT',
      }),
    });

    if (!response.ok) {
      const errData = await response.json();
      if (errData.XErr === 2148916233) throw new Error('No Xbox account linked to this Microsoft account');
      if (errData.XErr === 2148916238) throw new Error('Child account requires parental consent');
      throw new Error('XSTS authentication failed');
    }

    const data = await response.json();
    return {
      token: data.Token,
      uhs: data.DisplayClaims.xui[0].uhs,
    };
  }

  async authenticateMinecraft(xstsToken, uhs) {
    const response = await fetch('https://api.minecraftservices.com/authentication/login_with_xbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identityToken: `XBL3.0 x=${uhs};${xstsToken}`,
      }),
    });

    if (!response.ok) throw new Error('Minecraft authentication failed');
    const data = await response.json();
    return data.access_token;
  }

  async getMinecraftProfile(minecraftToken) {
    const response = await fetch('https://api.minecraftservices.com/minecraft/profile', {
      headers: { Authorization: `Bearer ${minecraftToken}` },
    });

    if (!response.ok) throw new Error('Failed to get Minecraft profile - account may not own Minecraft');
    return await response.json();
  }

  async logout() {
    this.profile = null;
    this.tokens = null;
    this.settingsManager.set('profile', null);
    this.settingsManager.set('tokens', null);
    return { success: true };
  }

  async getProfile() {
    return this.profile;
  }

  async refreshToken() {
    if (!this.tokens?.microsoftToken?.refresh_token) {
      return { success: false, error: 'No refresh token available' };
    }

    try {
      const body = new URLSearchParams({
        client_id: CLIENT_ID,
        refresh_token: this.tokens.microsoftToken.refresh_token,
        grant_type: 'refresh_token',
        scope: SCOPE,
      });

      const response = await fetch('https://login.microsoftonline.com/consumers/oauth2/v2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });

      if (!response.ok) throw new Error('Token refresh failed');

      const newMsToken = await response.json();
      const xboxToken = await this.authenticateXboxLive(newMsToken);
      const xstsToken = await this.authenticateXSTS(xboxToken.token);
      const minecraftToken = await this.authenticateMinecraft(xstsToken.token, xstsToken.uhs);

      this.tokens = {
        ...this.tokens,
        microsoftToken: newMsToken,
        xboxToken,
        xstsToken,
        minecraftToken,
        loginTime: Date.now(),
      };

      this.settingsManager.set('tokens', this.tokens);
      return { success: true, token: minecraftToken };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  getAccessToken() {
    return this.tokens?.minecraftToken;
  }
}

module.exports = { AuthManager };
