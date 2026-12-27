import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Layout } from './components/Layout';
import { DraftProvider } from './components/DraftProvider';
import { Dashboard } from './components/Dashboard';
import { SecureNotes } from './components/tools/SecureNotes';
import { PasswordGenerator } from './components/tools/PasswordGenerator';
import { PassphraseGenerator } from './components/tools/PassphraseGenerator';
import { PasswordStrength } from './components/tools/PasswordStrength';
import { HashGenerator } from './components/tools/HashGenerator';
import { TokenGenerator } from './components/tools/TokenGenerator';
import { EncryptionTool } from './components/tools/EncryptionTool';
import { HowItWorks } from './pages/HowItWorks';
import { Privacy } from './pages/Privacy';
import { Terms } from './pages/Terms';
import { NotFound } from './pages/NotFound';
import { BASE_PATH } from './lib/basePath';

function App() {
  return (
    <HelmetProvider>
      <Helmet
        titleTemplate="%s | Strongroom: Security Tools"
        defaultTitle="Strongroom: Security Tools"
      >
        <meta
          name="description"
          content="Client-side security tools: password and passphrase generators, strength analysis, hashing, encryption, and secure notes. Zero cloud, zero tracking."
        />
      </Helmet>
      <Router basename={BASE_PATH || '/'}>
        <DraftProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />

              {/* Tools */}
              <Route path="/tools/secure-notes" element={<SecureNotes />} />
              <Route
                path="/tools/password-generator"
                element={<PasswordGenerator />}
              />
              <Route
                path="/tools/passphrase-generator"
                element={<PassphraseGenerator />}
              />
              <Route
                path="/tools/password-strength"
                element={<PasswordStrength />}
              />
              <Route path="/tools/hash-generator" element={<HashGenerator />} />
              <Route
                path="/tools/token-generator"
                element={<TokenGenerator />}
              />
              <Route
                path="/tools/encryption-tool"
                element={<EncryptionTool />}
              />

              {/* Static Pages */}
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />

              {/* Any other address is a missing page */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Layout>
        </DraftProvider>
      </Router>
    </HelmetProvider>
  );
}

export default App;
