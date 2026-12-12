/** Where the installers live, shared by the download buttons and the daily link check. */
export const RELEASE_REPO = "educ-jkescritor/Pawse-Releases";
export const DOWNLOAD_BASE = `https://github.com/${RELEASE_REPO}/releases/latest/download`;
/** File names carry no version, so the links always serve the newest release. */
export const INSTALLER_FILES = ["PawseSetup.exe", "Pawse.dmg", "Pawse.AppImage", "Pawse.deb"];
