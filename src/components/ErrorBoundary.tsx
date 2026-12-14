import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

function parseFirestoreErrorMessage(raw: string): {
  summary: string;
  operation?: string;
  path?: string | null;
} {
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      operationType?: string;
      path?: string | null;
    };
    if (parsed && typeof parsed.error === 'string') {
      const isPermission = parsed.error.toLowerCase().includes('permission');
      return {
        summary: isPermission
          ? 'Akses Firestore ditolak oleh Security Rules. Pastikan rules di Firebase Console (project-checker-94133) sudah diperbarui dan akun Google Anda terverifikasi.'
          : parsed.error,
        operation: parsed.operationType,
        path: parsed.path,
      };
    }
  } catch {
    // Fallback to raw message
  }
  return { summary: raw };
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const details = parseFirestoreErrorMessage(this.state.error.message);

    return (
      <div className="min-h-screen bg-[#F6F5F2] px-4 py-12 text-[#141414]">
        <div className="mx-auto max-w-lg rounded-xl border border-neutral-300 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-base font-bold text-neutral-950">
                Terjadi Gangguan Sinkronisasi
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-700">
                {details.summary}
              </p>
              {details.operation && (
                <p className="mt-2 font-mono text-xs text-neutral-500">
                  Operasi: {details.operation}
                  {details.path ? ` · Path: ${details.path}` : ''}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B2B2B]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#C9A227]" />
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                >
                  Muat Ulang Halaman
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
