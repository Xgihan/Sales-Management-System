import {
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import EmptyState from './EmptyState';
import './DataTable.css';

const DataTable = ({
  columns = [],
  rows = [],
  loading = false,
  emptyMessage = 'No records found',
  emptyDescription = 'There is no data to display right now.',
  pagination,
  onRowClick,
  rowKey,
  skeletonRows = 5,
}) => {
  const getRowKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    if (typeof rowKey === 'string' && row?.[rowKey] !== undefined) return row[rowKey];
    return row?._id ?? row?.id ?? index;
  };

  const hasRows = Array.isArray(rows) && rows.length > 0;

  return (
    <div className="data-table-wrapper">
      {!loading && !hasRows ? (
        <div className="data-table-empty">
          <EmptyState title={emptyMessage} description={emptyDescription} />
        </div>
      ) : (
        <TableContainer className="data-table-container">
          <Table className="data-table" aria-label="data table">
            <TableHead>
              <TableRow>
                {columns.map((col) => (
                  <TableCell
                    key={col.id}
                    align={col.align || 'left'}
                    style={{
                      width: col.width,
                      minWidth: col.minWidth,
                    }}
                  >
                    {col.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading
                ? Array.from({ length: skeletonRows }).map((_, rowIndex) => (
                    <TableRow key={`skeleton-row-${rowIndex}`}>
                      {columns.map((col) => (
                        <TableCell key={`skeleton-cell-${rowIndex}-${col.id}`} align={col.align || 'left'}>
                          <Skeleton variant="text" height={24} animation="wave" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : rows.map((row, rowIndex) => (
                    <TableRow
                      key={getRowKey(row, rowIndex)}
                      hover
                      className={onRowClick ? 'data-table-row-clickable' : ''}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                    >
                      {columns.map((col) => (
                        <TableCell key={`${getRowKey(row, rowIndex)}-${col.id}`} align={col.align || 'left'}>
                          {col.render ? col.render(row, rowIndex) : row[col.id] ?? '-'}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!loading && pagination && pagination.totalPages > 1 && (
        <div className="data-table-pagination">
          <span className="data-table-pagination-info">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <Pagination
            count={pagination.totalPages}
            page={pagination.page}
            onChange={(_, pageValue) => pagination.onPageChange?.(pageValue)}
            color="primary"
            shape="rounded"
            size="small"
            showFirstButton
            showLastButton
          />
        </div>
      )}
    </div>
  );
};

export default DataTable;
