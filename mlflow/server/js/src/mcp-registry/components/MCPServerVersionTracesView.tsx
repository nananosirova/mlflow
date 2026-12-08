import { useMemo } from 'react';
import { useDesignSystemTheme } from '@databricks/design-system';
import {
  FilterOperator,
  MCP_SERVER_COLUMN_ID,
  MCP_SERVER_VERSION_COLUMN_ID,
  type TableFilter,
} from '@databricks/web-shared/genai-traces-table';

import { MonitoringConfigProvider, useMonitoringConfig } from '../../experiment-tracking/hooks/useMonitoringConfig';
import { getAbsoluteStartEndTime, useMonitoringFilters } from '../../experiment-tracking/hooks/useMonitoringFilters';
import { useMonitoringViewState } from '../../experiment-tracking/hooks/useMonitoringViewState';
import { TracesV3Logs } from '../../experiment-tracking/components/experiment-page/components/traces-v3/TracesV3Logs';
import { TracesV3PageWrapper } from '../../experiment-tracking/components/experiment-page/components/traces-v3/TracesV3PageWrapper';
import { TracesV3Toolbar } from '../../experiment-tracking/components/experiment-page/components/traces-v3/TracesV3Toolbar';

const MCPServerVersionTracesViewImpl = ({ serverName, versions }: { serverName: string; versions: string[] }) => {
  const { theme } = useDesignSystemTheme();
  const [monitoringFilters] = useMonitoringFilters();
  const monitoringConfig = useMonitoringConfig();
  const [viewState] = useMonitoringViewState();

  const timeRange = useMemo(() => {
    const { startTime, endTime } = getAbsoluteStartEndTime(monitoringConfig.dateNow, monitoringFilters);
    return {
      startTime: startTime ? new Date(startTime).getTime().toString() : undefined,
      endTime: endTime ? new Date(endTime).getTime().toString() : undefined,
    };
  }, [monitoringConfig.dateNow, monitoringFilters]);

  // Fixed, non-removable filters. The search covers the whole workspace, so the table is never
  // rendered without the server filter. Several version filters are sent as one `IN` list.
  const additionalFilters = useMemo<TableFilter[]>(
    () => [
      { column: MCP_SERVER_COLUMN_ID, operator: FilterOperator.EQUALS, value: serverName },
      ...versions.map((version) => ({
        column: MCP_SERVER_VERSION_COLUMN_ID,
        operator: FilterOperator.EQUALS,
        value: version,
      })),
    ],
    [serverName, versions],
  );

  return (
    <div
      css={{
        display: 'flex',
        flexDirection: 'column',
        gap: theme.spacing.sm,
        height: '100%',
        flex: 1,
        minWidth: 0,
        overflowY: 'hidden',
        paddingLeft: theme.spacing.md,
      }}
    >
      <TracesV3Toolbar viewState={viewState} />
      {viewState === 'logs' && (
        <TracesV3Logs
          workspaceWide
          endpointName=""
          timeRange={timeRange}
          additionalFilters={additionalFilters}
          disableActions
          columnStorageKeyPrefix="mcp-server-traces"
        />
      )}
    </div>
  );
};

/**
 * Displays the traces linked to an MCP server, searched across the active workspace. With no versions it shows
 * every trace linked to the server, including links that carry no version; with versions it shows the traces
 * linked to any of them. Pass a memoized `versions` array.
 */
export const MCPServerVersionTracesView = ({ serverName, versions }: { serverName: string; versions: string[] }) => (
  <TracesV3PageWrapper>
    <MonitoringConfigProvider>
      <MCPServerVersionTracesViewImpl serverName={serverName} versions={versions} />
    </MonitoringConfigProvider>
  </TracesV3PageWrapper>
);
