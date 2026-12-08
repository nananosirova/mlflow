import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { DesignSystemProvider } from '@databricks/design-system';
import {
  FilterOperator,
  MCP_SERVER_COLUMN_ID,
  MCP_SERVER_VERSION_COLUMN_ID,
} from '@databricks/web-shared/genai-traces-table';
import { MemoryRouter } from '../../common/utils/RoutingUtils';
import { MCPServerVersionTracesView } from './MCPServerVersionTracesView';

const mockTracesV3Logs = jest.fn();
jest.mock('../../experiment-tracking/components/experiment-page/components/traces-v3/TracesV3Logs', () => ({
  TracesV3Logs: (props: any) => {
    mockTracesV3Logs(props);
    return <div data-testid="traces-v3-logs" />;
  },
}));

jest.mock('../../experiment-tracking/components/experiment-page/components/traces-v3/TracesV3DateSelector', () => ({
  TracesV3DateSelector: () => <div data-testid="traces-date-selector" />,
}));

const tracesView = (props: React.ComponentProps<typeof MCPServerVersionTracesView>) => (
  <IntlProvider locale="en">
    <DesignSystemProvider>
      <MemoryRouter>
        <MCPServerVersionTracesView {...props} />
      </MemoryRouter>
    </DesignSystemProvider>
  </IntlProvider>
);

const renderTracesView = (props: React.ComponentProps<typeof MCPServerVersionTracesView>) => render(tracesView(props));

const lastTracesV3LogsProps = () => mockTracesV3Logs.mock.lastCall?.[0] as Record<string, unknown>;

describe('MCPServerVersionTracesView', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('searches the workspace for traces linked to the server version', () => {
    renderTracesView({ serverName: 'com.example/weather', versions: ['1.0.0'] });

    expect(screen.getByTestId('traces-date-selector')).toBeInTheDocument();
    expect(screen.getByTestId('traces-v3-logs')).toBeInTheDocument();
    const props = lastTracesV3LogsProps();
    expect(props).toMatchObject({
      workspaceWide: true,
      disableActions: true,
      columnStorageKeyPrefix: 'mcp-server-traces',
      additionalFilters: [
        { column: MCP_SERVER_COLUMN_ID, operator: FilterOperator.EQUALS, value: 'com.example/weather' },
        { column: MCP_SERVER_VERSION_COLUMN_ID, operator: FilterOperator.EQUALS, value: '1.0.0' },
      ],
    });
    expect(props).not.toHaveProperty('experimentIds');
    expect(props['timeRange']).toEqual({ startTime: expect.any(String), endTime: expect.any(String) });
  });

  it('keeps the same filter array across rerenders with the same versions', () => {
    const versions = ['1.0.0'];
    const { rerender } = renderTracesView({ serverName: 'com.example/weather', versions });
    const firstFilters = lastTracesV3LogsProps()['additionalFilters'];

    const renderCount = mockTracesV3Logs.mock.calls.length;
    rerender(tracesView({ serverName: 'com.example/weather', versions }));

    expect(mockTracesV3Logs.mock.calls.length).toBeGreaterThan(renderCount);
    expect(lastTracesV3LogsProps()['additionalFilters']).toBe(firstFilters);
  });

  it('follows the selected versions', () => {
    const { rerender } = renderTracesView({ serverName: 'com.example/weather', versions: ['1.0.0'] });

    rerender(tracesView({ serverName: 'com.example/weather', versions: ['2.0.0'] }));

    expect(lastTracesV3LogsProps()['additionalFilters']).toEqual([
      { column: MCP_SERVER_COLUMN_ID, operator: FilterOperator.EQUALS, value: 'com.example/weather' },
      { column: MCP_SERVER_VERSION_COLUMN_ID, operator: FilterOperator.EQUALS, value: '2.0.0' },
    ]);
  });

  it('shows every trace linked to the server when no version is selected', () => {
    renderTracesView({ serverName: 'com.example/weather', versions: [] });

    expect(screen.getByTestId('traces-v3-logs')).toBeInTheDocument();
    expect(lastTracesV3LogsProps()).toMatchObject({
      workspaceWide: true,
      additionalFilters: [
        { column: MCP_SERVER_COLUMN_ID, operator: FilterOperator.EQUALS, value: 'com.example/weather' },
      ],
    });
  });

  it('passes one version filter per selected version', () => {
    renderTracesView({ serverName: 'com.example/weather', versions: ['2.0.0', '1.0.0'] });

    expect(lastTracesV3LogsProps()['additionalFilters']).toEqual([
      { column: MCP_SERVER_COLUMN_ID, operator: FilterOperator.EQUALS, value: 'com.example/weather' },
      { column: MCP_SERVER_VERSION_COLUMN_ID, operator: FilterOperator.EQUALS, value: '2.0.0' },
      { column: MCP_SERVER_VERSION_COLUMN_ID, operator: FilterOperator.EQUALS, value: '1.0.0' },
    ]);
  });
});
