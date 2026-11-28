import React, { useState, useEffect } from "react";
import {
  Folder,
  UploadCloud,
  FileText,
  FileCode,
  Image as ImageIcon,
  Check,
  AlertCircle,
  ExternalLink,
  LogOut,
  LogIn,
  RefreshCw,
  HardDrive,
  Trash2,
  X,
  FileDown,
  Layers,
} from "lucide-react";
import { User } from "firebase/auth";
import {
  auth,
  signInWithGoogleDrive,
  signOutGoogle,
  subscribeToAuth,
  getStoredAccessToken,
} from "../services/firebaseAuth";
import {
  listDriveFiles,
  findOrCreateFolder,
  uploadDriveFile,
  exportCampaignPackageToDrive,
  buildHTMLDossierContent,
  buildToolboxMarkdown,
  DEFAULT_APP_FOLDER,
  DriveFileItem,
  DriveExportResult,
} from "../services/driveService";
import { SafetyCampaign } from "../types";
import { generatePosterSVG } from "../utils/posterSvg";

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCampaign?: SafetyCampaign | null;
  onImportCampaign?: (campaign: SafetyCampaign) => void;
  onShowToast: (msg: string) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  activeCampaign,
  onImportCampaign,
  onShowToast,
}) => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [token, setToken] = useState<string | null>(getStoredAccessToken());
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [appFolderId, setAppFolderId] = useState<string | null>(null);

  // Confirmation dialog state for mutating actions (Google Drive Requirement)
  const [pendingAction, setPendingAction] = useState<{
    type: "upload_package" | "upload_single" | "create_folder";
    title: string;
    description: string;
    execute: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((currentUser, currentToken) => {
      setUser(currentUser);
      setToken(currentToken);
    });
    return () => unsubscribe();
  }, []);

  // When modal opens and user is logged in with token, fetch files
  useEffect(() => {
    if (isOpen && user && token) {
      loadDriveData();
    }
  }, [isOpen, user, token]);

  const loadDriveData = async () => {
    setIsLoadingFiles(true);
    try {
      const folderId = await findOrCreateFolder(DEFAULT_APP_FOLDER);
      setAppFolderId(folderId);
      const files = await listDriveFiles(folderId);
      setDriveFiles(files);
    } catch (err: any) {
      console.error("Failed to load Google Drive files", err);
      onShowToast(`Drive notice: ${err.message || "Failed to load files"}`);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleSignIn = async () => {
    setIsAuthenticating(true);
    try {
      const res = await signInWithGoogleDrive();
      setUser(res.user);
      setToken(res.token);
      onShowToast(`Connected to Google Drive as ${res.user.displayName || res.user.email}`);
      await loadDriveData();
    } catch (err: any) {
      console.error("Sign-in failed", err);
      onShowToast(`Google Sign-In: ${err.message || "Could not complete sign in"}`);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutGoogle();
      setUser(null);
      setToken(null);
      setDriveFiles([]);
      setAppFolderId(null);
      onShowToast("Disconnected from Google Drive.");
    } catch (err: any) {
      console.error("Sign-out failed", err);
    }
  };

  // Trigger mutating action after user confirms
  const requestConfirmation = (
    type: "upload_package" | "upload_single" | "create_folder",
    title: string,
    description: string,
    execute: () => Promise<void>
  ) => {
    setPendingAction({ type, title, description, execute });
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction.execute;
    setPendingAction(null);
    setIsExporting(true);
    try {
      await action();
      await loadDriveData();
    } catch (err: any) {
      console.error("Action failed", err);
      onShowToast(`Error: ${err.message || "Operation failed"}`);
    } finally {
      setIsExporting(false);
    }
  };

  // Mutating Action 1: Export Complete Campaign Package
  const handleExportFullPackage = () => {
    if (!activeCampaign) return;
    requestConfirmation(
      "upload_package",
      "Google Drive: Export Complete Campaign Package",
      `Create a dedicated folder "SafetyStory - ${activeCampaign.campaignTitle}" in your Google Drive and upload 4 artifacts (Interactive HTML Dossier, JSON Data, Markdown Toolbox Talk, and Vector SVG Poster).`,
      async () => {
        const result = await exportCampaignPackageToDrive(activeCampaign);
        onShowToast(`Exported 4 assets to Google Drive folder "${result.folderName}"!`);
      }
    );
  };

  // Mutating Action 2: Export Standalone HTML Dossier
  const handleExportHTMLDossier = () => {
    if (!activeCampaign) return;
    requestConfirmation(
      "upload_single",
      "Google Drive: Upload HTML Dossier",
      `Upload standalone HTML dossier "${activeCampaign.campaignTitle}_Dossier.html" to folder "${DEFAULT_APP_FOLDER}".`,
      async () => {
        const folderId = await findOrCreateFolder(DEFAULT_APP_FOLDER);
        const html = buildHTMLDossierContent(activeCampaign);
        const res = await uploadDriveFile({
          name: `${activeCampaign.campaignTitle}_Dossier.html`,
          mimeType: "text/html",
          content: html,
          parentFolderId: folderId,
          description: `Interactive HTML dossier for ${activeCampaign.campaignTitle}`,
        });
        onShowToast(`Uploaded HTML Dossier to Google Drive!`);
      }
    );
  };

  // Mutating Action 3: Export Raw JSON
  const handleExportJSON = () => {
    if (!activeCampaign) return;
    requestConfirmation(
      "upload_single",
      "Google Drive: Upload Campaign JSON Backup",
      `Upload full campaign configuration "${activeCampaign.campaignTitle}_Data.json" to folder "${DEFAULT_APP_FOLDER}".`,
      async () => {
        const folderId = await findOrCreateFolder(DEFAULT_APP_FOLDER);
        const res = await uploadDriveFile({
          name: `${activeCampaign.campaignTitle}_Data.json`,
          mimeType: "application/json",
          content: JSON.stringify(activeCampaign, null, 2),
          parentFolderId: folderId,
          description: `Raw campaign JSON backup for ${activeCampaign.campaignTitle}`,
        });
        onShowToast(`Uploaded campaign JSON to Google Drive!`);
      }
    );
  };

  // Mutating Action 4: Export Toolbox Talk
  const handleExportToolbox = () => {
    if (!activeCampaign) return;
    requestConfirmation(
      "upload_single",
      "Google Drive: Upload Supervisor Toolbox Talk",
      `Upload Markdown field guide "${activeCampaign.campaignTitle}_ToolboxTalk.md" to folder "${DEFAULT_APP_FOLDER}".`,
      async () => {
        const folderId = await findOrCreateFolder(DEFAULT_APP_FOLDER);
        const md = buildToolboxMarkdown(activeCampaign);
        const res = await uploadDriveFile({
          name: `${activeCampaign.campaignTitle}_ToolboxTalk.md`,
          mimeType: "text/markdown",
          content: md,
          parentFolderId: folderId,
          description: `Toolbox talk markdown for ${activeCampaign.campaignTitle}`,
        });
        onShowToast(`Uploaded Toolbox Talk to Google Drive!`);
      }
    );
  };

  // Download & Import campaign JSON from Drive into app
  const handleImportDriveFile = async (file: DriveFileItem) => {
    if (!file.id || !onImportCampaign) return;
    try {
      const authHeader = `Bearer ${getStoredAccessToken()}`;
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`, {
        headers: { Authorization: authHeader },
      });
      if (!res.ok) throw new Error("Could not download file content from Drive");
      const campaignData = await res.json();
      if (!campaignData.campaignTitle && !campaignData.narrative) {
        throw new Error("Selected file does not appear to be a valid SafetyStory campaign JSON.");
      }
      onImportCampaign(campaignData);
      onShowToast(`Imported "${campaignData.campaignTitle}" from Google Drive!`);
      onClose();
    } catch (err: any) {
      onShowToast(`Import error: ${err.message || "Failed to load campaign"}`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1C1C]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-[#1C1C1C]/15 rounded-sm max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1C1C1C]/10 flex items-center justify-between bg-[#F9F8F6]">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-sm bg-[#FFF9F5] border border-[#FF5F1F]/30 flex items-center justify-center text-[#FF5F1F]">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-serif italic text-[#1C1C1C]">
                Google Drive Safety Workspace
              </h3>
              <p className="text-xs text-[#1C1C1C]/60 font-serif">
                Direct cloud sync, campaign archival, and dossier storage
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-sm hover:bg-[#1C1C1C]/5 text-[#1C1C1C]/60 hover:text-[#1C1C1C] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Account Bar */}
          <div className="p-4 rounded-sm border border-[#1C1C1C]/10 bg-[#F9F8F6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {user ? (
              <div className="flex items-center space-x-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "User"}
                    className="w-10 h-10 rounded-full border border-[#1C1C1C]/15"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#1C1C1C] text-white flex items-center justify-center font-bold text-sm">
                    {user.email?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
                <div>
                  <div className="text-xs font-bold text-[#1C1C1C]">
                    {user.displayName || "Google Account Connected"}
                  </div>
                  <div className="text-[11px] text-[#1C1C1C]/60">{user.email}</div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-emerald-600 flex items-center space-x-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Google Drive Access Granted</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1C1C1C]">
                  Connect Google Drive
                </div>
                <div className="text-xs text-[#1C1C1C]/60 font-serif">
                  Sign in with your Google account to automatically archive dossiers, talk sheets, and visual campaign packages.
                </div>
              </div>
            )}

            <div>
              {user ? (
                <button
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-sm border border-[#1C1C1C]/20 hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-[#1C1C1C]/80 text-[11px] font-bold uppercase tracking-wider transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              ) : (
                <button
                  onClick={handleSignIn}
                  disabled={isAuthenticating}
                  className="px-4 py-2 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-[11px] font-bold uppercase tracking-widest transition flex items-center space-x-2 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isAuthenticating ? "Connecting..." : "Sign in with Google"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Actions (when connected and activeCampaign exists) */}
          {user && activeCampaign && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1C1C]/70">
                  Save Active Campaign to Drive: &ldquo;{activeCampaign.campaignTitle}&rdquo;
                </h4>
                <span className="text-[10px] text-[#1C1C1C]/50 font-serif">
                  Folder: {DEFAULT_APP_FOLDER}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1-Click Complete Package */}
                <button
                  onClick={handleExportFullPackage}
                  disabled={isExporting}
                  className="p-3.5 rounded-sm bg-[#FFF9F5] border border-[#FF5F1F]/40 hover:border-[#FF5F1F] text-left transition group cursor-pointer sm:col-span-2 shadow-sm"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-sm bg-[#FF5F1F] text-white">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#1C1C1C] group-hover:text-[#FF5F1F] flex items-center justify-between">
                        <span>Export Full Campaign Package</span>
                        <span className="text-[9px] uppercase bg-[#FF5F1F] text-white px-1.5 py-0.5 rounded-xs">
                          Recommended
                        </span>
                      </div>
                      <div className="text-[11px] text-[#1C1C1C]/65 font-serif mt-0.5">
                        Creates campaign folder with HTML Dossier, JSON Backup, Markdown Talk Guide, &amp; SVG Poster.
                      </div>
                    </div>
                  </div>
                </button>

                {/* HTML Dossier */}
                <button
                  onClick={handleExportHTMLDossier}
                  disabled={isExporting}
                  className="p-3 rounded-sm bg-[#F9F8F6] border border-[#1C1C1C]/10 hover:border-[#FF5F1F] text-left transition group cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="p-1.5 rounded-sm bg-white text-[#FF5F1F] border border-[#FF5F1F]/20">
                      <FileCode className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#1C1C1C] group-hover:text-[#FF5F1F]">
                        Upload HTML Dossier
                      </div>
                      <div className="text-[10px] text-[#1C1C1C]/60 font-serif">
                        Self-contained web report
                      </div>
                    </div>
                  </div>
                </button>

                {/* Toolbox Talk Markdown */}
                <button
                  onClick={handleExportToolbox}
                  disabled={isExporting}
                  className="p-3 rounded-sm bg-[#F9F8F6] border border-[#1C1C1C]/10 hover:border-[#FF5F1F] text-left transition group cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="p-1.5 rounded-sm bg-white text-[#FF5F1F] border border-[#FF5F1F]/20">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#1C1C1C] group-hover:text-[#FF5F1F]">
                        Upload Toolbox Talk (.md)
                      </div>
                      <div className="text-[10px] text-[#1C1C1C]/60 font-serif">
                        Supervisor 4-minute sheet
                      </div>
                    </div>
                  </div>
                </button>

                {/* Raw JSON Data */}
                <button
                  onClick={handleExportJSON}
                  disabled={isExporting}
                  className="p-3 rounded-sm bg-[#F9F8F6] border border-[#1C1C1C]/10 hover:border-[#FF5F1F] text-left transition group cursor-pointer sm:col-span-2"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="p-1.5 rounded-sm bg-white text-[#FF5F1F] border border-[#FF5F1F]/20">
                      <UploadCloud className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#1C1C1C] group-hover:text-[#FF5F1F]">
                        Backup Raw JSON Campaign File
                      </div>
                      <div className="text-[10px] text-[#1C1C1C]/60 font-serif">
                        Can be re-imported anytime directly from your Google Drive
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Drive Files Browser */}
          {user && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Folder className="w-4 h-4 text-[#FF5F1F]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1C1C]">
                    Your SafetyStory Files in Drive ({driveFiles.length})
                  </h4>
                </div>
                <button
                  onClick={loadDriveData}
                  disabled={isLoadingFiles}
                  className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 hover:text-[#1C1C1C] flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingFiles ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {isLoadingFiles ? (
                <div className="p-8 text-center text-xs text-[#1C1C1C]/50 font-serif italic">
                  Connecting to Google Drive and scanning files...
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="p-8 border border-dashed border-[#1C1C1C]/15 rounded-sm text-center space-y-2">
                  <Folder className="w-8 h-8 text-[#1C1C1C]/30 mx-auto" />
                  <p className="text-xs text-[#1C1C1C]/60 font-serif">
                    No files found yet in your &ldquo;{DEFAULT_APP_FOLDER}&rdquo; folder.
                  </p>
                  <p className="text-[11px] text-[#1C1C1C]/40">
                    Use the export buttons above to sync your first campaign!
                  </p>
                </div>
              ) : (
                <div className="border border-[#1C1C1C]/10 rounded-sm divide-y divide-[#1C1C1C]/5 max-h-56 overflow-y-auto">
                  {driveFiles.map((file) => {
                    const isJson = file.name.endsWith(".json") || file.mimeType.includes("json");
                    return (
                      <div
                        key={file.id}
                        className="p-3 flex items-center justify-between hover:bg-[#F9F8F6] transition text-xs"
                      >
                        <div className="flex items-center space-x-3 overflow-hidden">
                          {file.mimeType.includes("folder") ? (
                            <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : file.mimeType.includes("html") ? (
                            <FileCode className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : isJson ? (
                            <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-[#FF5F1F] shrink-0" />
                          )}
                          <div className="truncate">
                            <span className="font-bold text-[#1C1C1C] truncate block">
                              {file.name}
                            </span>
                            <span className="text-[10px] text-[#1C1C1C]/50 font-serif">
                              {file.modifiedTime
                                ? new Date(file.modifiedTime).toLocaleDateString()
                                : "Cloud file"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0 ml-3">
                          {isJson && onImportCampaign && (
                            <button
                              onClick={() => handleImportDriveFile(file)}
                              className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-xs bg-[#1C1C1C] text-white hover:bg-[#FF5F1F] transition cursor-pointer flex items-center space-x-1"
                              title="Import this campaign into SafetyStory"
                            >
                              <FileDown className="w-3 h-3" />
                              <span>Import</span>
                            </button>
                          )}
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-xs hover:bg-[#1C1C1C]/10 text-[#1C1C1C]/60 hover:text-[#1C1C1C] transition cursor-pointer"
                              title="Open in Google Drive"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#1C1C1C]/10 bg-[#F9F8F6] flex items-center justify-between text-[11px] text-[#1C1C1C]/60">
          <span className="font-serif italic">
            Safe Google Drive API integration via OAuth 2.0 &bull; No sensitive keys stored
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-sm bg-white border border-[#1C1C1C]/15 hover:bg-[#1C1C1C] hover:text-white text-[11px] font-bold uppercase tracking-wider transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for mutating Google Drive actions */}
      {pendingAction && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#1C1C1C]/20 rounded-sm p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start space-x-3">
              <div className="p-2 rounded-sm bg-[#FFF9F5] text-[#FF5F1F] border border-[#FF5F1F]/30 shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#1C1C1C]">
                  {pendingAction.title}
                </h4>
                <p className="text-xs text-[#1C1C1C]/70 font-serif leading-relaxed">
                  {pendingAction.description}
                </p>
              </div>
            </div>

            <div className="p-3 bg-[#F9F8F6] border border-[#1C1C1C]/10 rounded-sm text-[11px] text-[#1C1C1C]/60 font-mono">
              Action: Google Drive REST v3 Multipart Upload
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setPendingAction(null)}
                className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm border border-[#1C1C1C]/15 hover:bg-[#F0EFEC] text-[#1C1C1C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                className="px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm bg-[#FF5F1F] hover:bg-[#e04f14] text-white shadow-sm cursor-pointer"
              >
                Confirm &amp; Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
