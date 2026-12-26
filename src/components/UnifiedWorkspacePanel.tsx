import { Calculator, Code2, FileText, Globe, GraduationCap, Palette, X } from 'lucide-react';
import { GenerativeArtSpec } from '../services/creativeService';
import {
  CodeProject,
  ComplexityMode,
  DocumentItem,
  KnowledgeEntry,
  LanguageMode,
  PersonalityMode,
  ProviderSettings,
  ToolPanelTab,
  TwinConfig,
} from '../types/auramind';
import { CodeStudioView } from './CodeStudioView';
import { CreativeStudioView } from './CreativeStudioView';
import { DocumentsView } from './DocumentsView';
import { ExplorerView } from './ExplorerView';
import { MathUnitsView } from './MathUnitsView';
import { StudyStudioView } from './StudyStudioView';

interface UnifiedWorkspacePanelProps {
  open: boolean;
  activeTab: ToolPanelTab;
  onChangeTab: (tab: ToolPanelTab) => void;
  onClose: () => void;
  codeProject: CodeProject;
  onUpdateCodeProject: (next: CodeProject) => void;
  documents: DocumentItem[];
  onAddDocuments: (docs: DocumentItem[]) => void;
  onDeleteDocument: (id: string) => void;
  onAskDocsInChat: (docIds: string[], prompt: string) => void;
  onAskStudyInChat?: (prompt: string) => void;
  studyLaunch?: { topic?: string; mode?: 'flashcards' | 'quiz'; nonce: number } | null;
  studyResetSignal?: number;
  remixArt?: GenerativeArtSpec | null;
  providerSettings: ProviderSettings;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
}

export function UnifiedWorkspacePanel({
  open,
  activeTab,
  onChangeTab,
  onClose,
  codeProject,
  onUpdateCodeProject,
  documents,
  onAddDocuments,
  onDeleteDocument,
  onAskDocsInChat,
  onAskStudyInChat,
  studyLaunch,
  studyResetSignal,
  remixArt,
  providerSettings,
  twin,
  knowledgeBase,
  language,
  complexity,
  personality,
}: UnifiedWorkspacePanelProps) {
  if (!open) return null;

  const tabs: Array<{ id: ToolPanelTab; label: string; icon: React.ReactNode }> = [
    { id: 'code', label: 'Code Canvas', icon: <Code2 size={14} /> },
    { id: 'create', label: 'Creative Lab', icon: <Palette size={14} /> },
    { id: 'study', label: 'Study & Quiz', icon: <GraduationCap size={14} /> },
    { id: 'docs', label: `Docs (${documents.length})`, icon: <FileText size={14} /> },
    { id: 'math', label: 'Math & Units', icon: <Calculator size={14} /> },
    { id: 'explorer', label: 'Explorer', icon: <Globe size={14} /> },
  ];

  return (
    <aside className="side-canvas-drawer" aria-label="Canvas and Tools Drawer">
      <div className="side-canvas-header">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : ''}`}
              onClick={() => onChangeTab(t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="icon-btn btn-sm"
          aria-label="Close canvas panel"
          onClick={onClose}
        >
          <X size={15} />
        </button>
      </div>

      <div className="side-canvas-body">
        {activeTab === 'code' && (
          <CodeStudioView
            project={codeProject}
            providerSettings={providerSettings}
            twin={twin}
            knowledgeBase={knowledgeBase}
            language={language}
            complexity={complexity}
            personality={personality}
            onUpdateProject={onUpdateCodeProject}
          />
        )}

        {activeTab === 'docs' && (
          <DocumentsView
            documents={documents}
            complexity={complexity}
            onAddDocuments={onAddDocuments}
            onDeleteDocument={onDeleteDocument}
            onAskInChat={onAskDocsInChat}
          />
        )}

        {activeTab === 'create' && (
          <CreativeStudioView
            initialArt={remixArt}
            onSendCreativePrompt={(prompt) => {
              onAskStudyInChat?.(prompt);
            }}
          />
        )}

        {activeTab === 'study' && (
          <StudyStudioView
            documents={documents}
            onAskInChat={onAskStudyInChat}
            studyLaunch={studyLaunch}
            resetSignal={studyResetSignal}
          />
        )}

        {activeTab === 'math' && <MathUnitsView />}
        {activeTab === 'explorer' && <ExplorerView />}
      </div>
    </aside>
  );
}
