import { useMemo, type ReactNode } from 'react';
import { useReactTable_unverifiedWithReact18 as useReactTable } from '@databricks/web-shared/react-table';
import {
  ChevronRightIcon,
  Table,
  TableCell,
  TableHeader,
  TableRow,
  TableRowSelectCell,
  TableSkeletonRows,
  Typography,
  useDesignSystemTheme,
} from '@databricks/design-system';
import type { ColumnDef } from '@tanstack/react-table';
import { flexRender, getCoreRowModel } from '@tanstack/react-table';
import { FormattedMessage } from 'react-intl';

export interface RegistryVersionCompareMode {
  comparedKey?: string;
  /** Controls that pick a row as the baseline or the compared version, replacing row selection. */
  renderControls: (key: string, state: { isSelected: boolean; isCompared: boolean }) => ReactNode;
}

export interface RegistryVersionSelection {
  /** Keys of the ticked rows. */
  selectedKeys: string[];
  onToggle: (key: string) => void;
  /** Called by the header checkbox, which is ticked when every listed row is and dashed when only some are. */
  onToggleAll: () => void;
  selectAllLabel: string;
  getSelectLabel: (key: string) => string;
}

// TableRowSelectCell aligns its checkbox to the top; the rows here are taller than one line.
const selectCellAlign = { '.table-row-select-cell': { alignItems: 'center' } } as const;

/**
 * The version column of a registry detail page: one selectable row per version, with a chevron on the selected
 * one. Shared by the MCP and Skill registries, which render their own row content.
 */
export const RegistryVersionList = <V,>({
  versions,
  getVersionKey,
  renderVersion,
  selectedKey,
  onSelect,
  header,
  componentId,
  emptyState,
  isLoading,
  hasMoreVersions,
  compareMode,
  selection,
}: {
  versions?: V[];
  getVersionKey: (version: V) => string;
  renderVersion: (version: V) => ReactNode;
  selectedKey?: string;
  onSelect: (key: string) => void;
  header: string;
  /** Prefix for the list's component IDs, e.g. `mlflow.mcp_registry.detail.versions`. */
  componentId: string;
  /** Rendered when loading has finished and there are no versions. */
  emptyState: ReactNode;
  isLoading?: boolean;
  /** The page shows a capped number of versions; this says some were left out. */
  hasMoreVersions?: boolean;
  compareMode?: RegistryVersionCompareMode;
  /**
   * Opt-in: gives every row a checkbox and the header a select-all checkbox, replacing row selection. Clicking a
   * row ticks it. Not meant to be combined with `compareMode`.
   */
  selection?: RegistryVersionSelection;
}) => {
  const { theme } = useDesignSystemTheme();

  const columns = useMemo<ColumnDef<V>[]>(
    () => [{ id: 'version', header, cell: ({ row }) => renderVersion(row.original) }],
    [header, renderVersion],
  );

  const table = useReactTable('mlflow/server/js/src/common/components/RegistryVersionList.tsx', {
    data: versions ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: getVersionKey,
  });

  const isEmpty = !isLoading && !versions?.length;

  const tickedKeys = useMemo(() => new Set(selection?.selectedKeys), [selection?.selectedKeys]);
  const rows = table.getRowModel().rows;
  const tickedRowCount = rows.filter((row) => tickedKeys.has(row.id)).length;
  const allRowsTicked = rows.length > 0 && tickedRowCount === rows.length;

  const headerCells = table.getLeafHeaders().map((leafHeader) => (
    <TableHeader componentId={`${componentId}.header`} key={leafHeader.id}>
      {flexRender(leafHeader.column.columnDef.header, leafHeader.getContext())}
    </TableHeader>
  ));

  return (
    <div css={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <Table
        scrollable
        empty={isEmpty ? emptyState : null}
        // `someRowsSelected` is what reveals the row checkboxes; keep them visible at all times so it is clear
        // the rows can be ticked, instead of only on hover.
        someRowsSelected={selection ? true : undefined}
      >
        {selection ? (
          <TableRow isHeader css={selectCellAlign}>
            <TableRowSelectCell
              componentId={`${componentId}.select_all`}
              checked={allRowsTicked}
              indeterminate={tickedRowCount > 0 && !allRowsTicked}
              onChange={selection.onToggleAll}
              isDisabled={isLoading || rows.length === 0}
              checkboxLabel={selection.selectAllLabel}
            />
            {headerCells}
          </TableRow>
        ) : (
          <TableRow isHeader>{headerCells}</TableRow>
        )}
        {isLoading ? (
          <TableSkeletonRows table={table} />
        ) : (
          rows.map((row) => {
            const key = row.id;
            if (selection) {
              const isTicked = tickedKeys.has(key);
              return (
                <TableRow
                  key={key}
                  aria-selected={isTicked}
                  css={{ cursor: 'pointer', ...selectCellAlign }}
                  onClick={() => selection.onToggle(key)}
                >
                  <TableRowSelectCell
                    componentId={`${componentId}.select_row`}
                    checked={isTicked}
                    onChange={() => selection.onToggle(key)}
                    checkboxLabel={selection.getSelectLabel(key)}
                    // The row ticks itself when clicked; a click on the checkbox must not tick it twice.
                    onClick={(event: React.MouseEvent) => event.stopPropagation()}
                  />
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id} css={{ alignItems: 'center' }}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              );
            }
            const isSelected = selectedKey === key;
            const isCompared = compareMode?.comparedKey === key;
            const selectable = !compareMode;
            return (
              <TableRow
                key={key}
                tabIndex={selectable ? 0 : undefined}
                aria-selected={isSelected}
                css={{
                  backgroundColor: !selectable
                    ? isSelected || isCompared
                      ? theme.colors.actionDefaultBackgroundHover
                      : 'transparent'
                    : isSelected
                      ? theme.colors.actionDefaultBackgroundPress
                      : 'transparent',
                  cursor: selectable ? 'pointer' : 'default',
                }}
                onClick={selectable ? () => onSelect(key) : undefined}
                onKeyDown={
                  selectable
                    ? (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onSelect(key);
                        }
                      }
                    : undefined
                }
              >
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} css={{ alignItems: 'center' }}>
                    <div
                      css={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      {selectable && isSelected && (
                        <div
                          css={{
                            width: theme.spacing.md * 2,
                            display: 'flex',
                            alignItems: 'center',
                            paddingRight: theme.spacing.sm,
                          }}
                        >
                          <ChevronRightIcon />
                        </div>
                      )}
                    </div>
                  </TableCell>
                ))}
                {compareMode?.renderControls(key, { isSelected, isCompared })}
              </TableRow>
            );
          })
        )}
      </Table>
      {hasMoreVersions && (
        <Typography.Hint css={{ padding: theme.spacing.sm, textAlign: 'center' }}>
          <FormattedMessage
            defaultMessage="Only the most recent 100 versions are shown."
            description="Hint when a registry entity has more versions than its detail page lists"
          />
        </Typography.Hint>
      )}
    </div>
  );
};
