import { useCallback, useMemo, useState } from 'react';
import type { MCPServerVersion } from '../types';

/**
 * The versions ticked in the Traces mode of the MCP server details page. Nothing ticked means the traces of
 * every version of the server, including traces linked to it without a version.
 */
export const useMCPServerTracedVersions = (serverName: string, versions: MCPServerVersion[] | undefined) => {
  // Kept together with the server it belongs to, so that the ticks of one server never apply to another.
  const [ticked, setTicked] = useState<{ serverName: string; versions: string[] }>({ serverName, versions: [] });

  const listedVersions = useMemo(() => versions?.map(({ version }) => version) ?? [], [versions]);

  // In the order of the list, and without versions that are not listed, such as a deleted one.
  const tracedVersions = useMemo(
    () =>
      ticked.serverName === serverName ? listedVersions.filter((version) => ticked.versions.includes(version)) : [],
    [ticked, serverName, listedVersions],
  );

  const toggleTracedVersion = useCallback(
    (version: string) => {
      setTicked((current) => {
        const currentVersions = current.serverName === serverName ? current.versions : [];
        return {
          serverName,
          versions: currentVersions.includes(version)
            ? currentVersions.filter((tickedVersion) => tickedVersion !== version)
            : [...currentVersions, version],
        };
      });
    },
    [serverName],
  );

  // Ticks every listed version, or clears the ticks when all of them are ticked already.
  const toggleAllTracedVersions = useCallback(() => {
    setTicked((current) => {
      const currentVersions = current.serverName === serverName ? current.versions : [];
      const allTicked =
        listedVersions.length > 0 && listedVersions.every((version) => currentVersions.includes(version));
      return { serverName, versions: allTicked ? [] : listedVersions };
    });
  }, [serverName, listedVersions]);

  return { tracedVersions, toggleTracedVersion, toggleAllTracedVersions };
};
