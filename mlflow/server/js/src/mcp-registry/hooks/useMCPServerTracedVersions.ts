import { useCallback, useMemo, useState } from 'react';
import type { MCPServerVersion } from '../types';

/**
 * What the Traces mode of the MCP server details page shows: every trace linked to the server (the start,
 * which includes traces linked without a version), or the traces of the ticked versions. With "all traces"
 * off and no version ticked there is nothing to show.
 */
export const useMCPServerTracedVersions = (serverName: string, versions: MCPServerVersion[] | undefined) => {
  // Kept together with the server it belongs to, so that the choice made for one server never applies to another.
  const [selection, setSelection] = useState<{ serverName: string; allTraces: boolean; versions: string[] }>({
    serverName,
    allTraces: true,
    versions: [],
  });
  const isCurrentServer = selection.serverName === serverName;

  const listedVersions = useMemo(() => versions?.map(({ version }) => version) ?? [], [versions]);

  const showAllTraces = !isCurrentServer || selection.allTraces;

  // In the order of the list, and without versions that are not listed, such as a deleted one.
  const tracedVersions = useMemo(
    () => (isCurrentServer ? listedVersions.filter((version) => selection.versions.includes(version)) : []),
    [isCurrentServer, selection.versions, listedVersions],
  );

  // Ticking a version turns "all traces" off.
  const toggleTracedVersion = useCallback(
    (version: string) => {
      setSelection((current) => {
        const currentVersions = current.serverName === serverName ? current.versions : [];
        return {
          serverName,
          allTraces: false,
          versions: currentVersions.includes(version)
            ? currentVersions.filter((tickedVersion) => tickedVersion !== version)
            : [...currentVersions, version],
        };
      });
    },
    [serverName],
  );

  // Either way no version stays ticked: on shows every trace, off shows none until a version is ticked.
  const setShowAllTraces = useCallback(
    (allTraces: boolean) => setSelection({ serverName, allTraces, versions: [] }),
    [serverName],
  );

  return { showAllTraces, tracedVersions, toggleTracedVersion, setShowAllTraces };
};
