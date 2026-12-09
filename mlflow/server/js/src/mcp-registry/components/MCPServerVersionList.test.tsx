import { describe, it, expect, jest } from '@jest/globals';
import { MCPServerDetailViewMode, MCPStatus } from '../types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { DesignSystemProvider } from '@databricks/design-system';
import { MCPServerVersionList } from './MCPServerVersionList';
import { createMockMCPServerVersion } from '../test-utils';

const renderVersionList = (props: Partial<React.ComponentProps<typeof MCPServerVersionList>> = {}) => {
  const defaultProps = {
    versions: [],
    onSelectVersion: jest.fn(),
    serverDisplayName: 'Test Server',
    aliasesByVersion: {},
    ...props,
  };
  return render(
    <IntlProvider locale="en">
      <DesignSystemProvider>
        <MCPServerVersionList {...defaultProps} />
      </DesignSystemProvider>
    </IntlProvider>,
  );
};

describe('MCPServerVersionList', () => {
  it('renders empty state when no versions exist', () => {
    renderVersionList({ versions: [] });
    expect(screen.getByText('No versions')).toBeInTheDocument();
  });

  it('renders version numbers', () => {
    const versions = [
      createMockMCPServerVersion({ version: '2.0.0' }),
      createMockMCPServerVersion({ version: '1.0.0' }),
    ];
    renderVersionList({ versions });
    expect(screen.getByText('2.0.0')).toBeInTheDocument();
    expect(screen.getByText('1.0.0')).toBeInTheDocument();
  });

  it('renders status tags', () => {
    const versions = [
      createMockMCPServerVersion({ version: '1.0.0', status: MCPStatus.ACTIVE }),
      createMockMCPServerVersion({ version: '0.9.0', status: MCPStatus.DRAFT }),
    ];
    renderVersionList({ versions });
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('draft')).toBeInTheDocument();
  });

  it('calls onSelectVersion when a row is clicked', async () => {
    const onSelectVersion = jest.fn();
    const versions = [createMockMCPServerVersion({ version: '1.0.0' })];
    renderVersionList({ versions, onSelectVersion });
    await userEvent.click(screen.getByText('1.0.0'));
    expect(onSelectVersion).toHaveBeenCalledWith('1.0.0');
  });

  it('highlights the selected version row', () => {
    const versions = [
      createMockMCPServerVersion({ version: '2.0.0' }),
      createMockMCPServerVersion({ version: '1.0.0' }),
    ];
    renderVersionList({ versions, selectedVersion: '1.0.0' });
    const selectedRow = screen.getByRole('row', { selected: true });
    expect(selectedRow).toBeInTheDocument();
  });

  it('renders version title when different from server name', () => {
    const versions = [
      createMockMCPServerVersion({
        version: '1.0.0',
        server_json: {
          name: 'io.github.test/server',
          version: '1.0.0',
          title: 'Custom Name',
        },
      }),
    ];
    renderVersionList({ versions, serverDisplayName: 'Server Name' });
    expect(screen.getByText('Custom Name')).toBeInTheDocument();
  });

  it('shows truncation warning when hasMoreVersions is true', () => {
    const versions = Array.from({ length: 100 }, (_, i) => createMockMCPServerVersion({ version: `${i + 1}.0.0` }));
    renderVersionList({ versions, hasMoreVersions: true });
    expect(screen.getByText('Only the most recent 100 versions are shown.')).toBeInTheDocument();
  });

  it('does not show truncation warning when hasMoreVersions is false', () => {
    const versions = [createMockMCPServerVersion({ version: '1.0.0' })];
    renderVersionList({ versions, hasMoreVersions: false });
    expect(screen.queryByText('Only the most recent 100 versions are shown.')).not.toBeInTheDocument();
  });

  describe('traces mode', () => {
    const versions = ['3.0.0', '2.0.0', '1.0.0'].map((version) => createMockMCPServerVersion({ version }));

    const renderTracesList = (tracedVersions: string[], props: Parameters<typeof renderVersionList>[0] = {}) => {
      const handlers = {
        onSelectVersion: jest.fn(),
        onToggleTracedVersion: jest.fn(),
        onShowAllTracesChange: jest.fn(),
      };
      renderVersionList({
        versions,
        mode: MCPServerDetailViewMode.TRACES,
        selectedVersion: '2.0.0',
        tracedVersions,
        showAllTraces: tracedVersions.length === 0,
        ...handlers,
        ...props,
      });
      return handlers;
    };

    const allTraces = () => screen.getByRole('button', { name: 'All traces' });
    const versionCheckbox = (version: string) => screen.getByRole('checkbox', { name: `Select version ${version}` });

    it.each([MCPServerDetailViewMode.PREVIEW, MCPServerDetailViewMode.COMPARE])(
      'renders no checkboxes and no All traces button in %s mode',
      (mode) => {
        renderTracesList(['1.0.0'], { mode });
        expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
        expect(screen.queryByRole('button', { name: 'All traces' })).not.toBeInTheDocument();
      },
    );

    it('renders an unticked checkbox per version and a pressed All traces button by default', () => {
      renderTracesList([]);

      expect(screen.getAllByRole('checkbox')).toHaveLength(3);
      expect(allTraces()).toHaveAttribute('aria-pressed', 'true');
      versions.forEach(({ version }) => expect(versionCheckbox(version)).not.toBeChecked());
      // The version picked for Preview is not shown as selected here.
      expect(screen.queryByRole('row', { selected: true })).not.toBeInTheDocument();
    });

    it('unpresses All traces when versions are ticked', () => {
      renderTracesList(['1.0.0', '3.0.0']);

      expect(allTraces()).toHaveAttribute('aria-pressed', 'false');
      expect(versionCheckbox('1.0.0')).toBeChecked();
      expect(versionCheckbox('2.0.0')).not.toBeChecked();
      expect(versionCheckbox('3.0.0')).toBeChecked();
      expect(screen.getAllByRole('row', { selected: true })).toHaveLength(2);
    });

    it('keeps All traces unpressed when every version is ticked', () => {
      renderTracesList(['3.0.0', '2.0.0', '1.0.0']);

      expect(allTraces()).toHaveAttribute('aria-pressed', 'false');
    });

    it('toggles a version once when its checkbox is clicked', async () => {
      const { onToggleTracedVersion, onSelectVersion } = renderTracesList([]);

      await userEvent.click(versionCheckbox('2.0.0'));

      expect(onToggleTracedVersion).toHaveBeenCalledTimes(1);
      expect(onToggleTracedVersion).toHaveBeenCalledWith('2.0.0');
      expect(onSelectVersion).not.toHaveBeenCalled();
    });

    it('toggles a version once when its row is clicked, leaving the previewed version alone', async () => {
      const { onToggleTracedVersion, onSelectVersion } = renderTracesList([]);

      await userEvent.click(screen.getByText('1.0.0'));

      expect(onToggleTracedVersion).toHaveBeenCalledTimes(1);
      expect(onToggleTracedVersion).toHaveBeenCalledWith('1.0.0');
      expect(onSelectVersion).not.toHaveBeenCalled();
    });

    it('turns all traces on from the unpressed All traces button', async () => {
      const { onShowAllTracesChange, onToggleTracedVersion } = renderTracesList(['1.0.0']);

      await userEvent.click(allTraces());

      expect(onShowAllTracesChange).toHaveBeenCalledTimes(1);
      expect(onShowAllTracesChange).toHaveBeenCalledWith(true);
      expect(onToggleTracedVersion).not.toHaveBeenCalled();
    });

    it('turns all traces off from the pressed All traces button', async () => {
      const { onShowAllTracesChange } = renderTracesList([]);

      await userEvent.click(allTraces());

      expect(onShowAllTracesChange).toHaveBeenCalledTimes(1);
      expect(onShowAllTracesChange).toHaveBeenCalledWith(false);
    });

    it('shows All traces unpressed with nothing ticked when it was turned off', () => {
      renderTracesList([], { showAllTraces: false });

      expect(allTraces()).toHaveAttribute('aria-pressed', 'false');
      expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    });

    it('shows All traces pressed for a server without versions', () => {
      renderTracesList([], { versions: [] });
      expect(allTraces()).toHaveAttribute('aria-pressed', 'true');
    });
  });
});
