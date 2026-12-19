import { Check, Edit3, ListTree, Plus, Trash2, X } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  LoadingSpinner,
  Select,
} from '../ui/index.js';

export function CategoriesTab({
  categories,
  categoryLoading,
  categoryError,
  newCategoryName,
  setNewCategoryName,
  newCategoryType,
  setNewCategoryType,
  handleAddCategory,
  editingCategoryId,
  editingCategoryName,
  setEditingCategoryName,
  editingCategoryType,
  setEditingCategoryType,
  startEditCategory,
  setEditingCategoryId,
  handleSaveCategoryEdit,
  handleDeleteCategory,
}) {
  return (
    <div className="space-y-5">
      {categoryError && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-warning-soft)',
            borderColor: 'var(--app-warning-border)',
            color: 'var(--app-warning-text)',
          }}
        >
          {categoryError}
        </div>
      )}

      <form
        onSubmit={handleAddCategory}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_180px_auto] lg:items-end"
      >
        <Input
          label="Tên danh mục mới"
          placeholder="Ví dụ: Cà phê, Thưởng dự án..."
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
        />
        <Select
          label="Loại danh mục"
          value={newCategoryType}
          onChange={(e) => setNewCategoryType(e.target.value)}
        >
          <option value="expense">Chi tiêu</option>
          <option value="income">Thu nhập</option>
        </Select>
        <Button type="submit" leftIcon={Plus} size="lg" className="sm:col-span-2 lg:col-span-1">
          Thêm danh mục
        </Button>
      </form>

      <div className="max-h-[540px] space-y-2.5 overflow-y-auto ds-scrollbar pr-1">
        {categoryLoading ? (
          <div className="flex items-center justify-center py-10">
            <LoadingSpinner label="Đang tải danh mục..." />
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={ListTree}
            title="Chưa có danh mục nào"
            description="Thêm danh mục thu hoặc chi mới ở biểu mẫu phía trên."
          />
        ) : (
          categories.map((item) =>
            editingCategoryId === item.id ? (
              <form
                key={item.id}
                onSubmit={handleSaveCategoryEdit}
                className="grid gap-2.5 rounded-2xl border border-app-primary-border bg-app-soft/80 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_auto_auto] lg:items-center"
              >
                <Input
                  value={editingCategoryName}
                  onChange={(e) => setEditingCategoryName(e.target.value)}
                />
                <Select
                  value={editingCategoryType}
                  onChange={(e) => setEditingCategoryType(e.target.value)}
                >
                  <option value="expense">Chi tiêu</option>
                  <option value="income">Thu nhập</option>
                </Select>
                <Button type="submit" size="sm" leftIcon={Check}>
                  Lưu
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={X}
                  onClick={() => setEditingCategoryId('')}
                >
                  Hủy
                </Button>
              </form>
            ) : (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-app-border bg-app-surface/80 px-4 py-3 transition-colors hover:bg-app-soft"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="truncate text-sm font-semibold text-app-text">
                    {item.name}
                  </span>
                  <Badge
                    variant={item.type === 'income' ? 'income' : 'expense'}
                    size="sm"
                  >
                    {item.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={Edit3}
                    onClick={() => startEditCategory(item)}
                  >
                    Sửa
                  </Button>
                  <Button
                    variant="danger-soft"
                    size="sm"
                    leftIcon={Trash2}
                    onClick={() => handleDeleteCategory(item.id)}
                  >
                    Xóa
                  </Button>
                </div>
              </div>
            )
          )
        )}
      </div>
    </div>
  );
}
