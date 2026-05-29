import React from 'react';

export const ItemStatus = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Tình trạng món</h1>
        <p className="text-gray-500">Bật/tắt nhanh trạng thái khả dụng của món ăn.</p>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6 text-center text-gray-500">Danh sách tình trạng món</div>
      </div>
    </div>
  );
};
