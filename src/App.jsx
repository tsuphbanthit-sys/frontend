import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('ALL'); // 'ALL' | 'BORROWED' | 'RETURNED'
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [selectedItemId, setSelectedItemId] = useState('');
  const [borrowerName, setBorrowerName] = useState('');
  const [alert, setAlert] = useState({ show: false, message: '', type: '' });

  useEffect(() => {
    fetchItems();
    fetchLogs();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch(`${API_BASE}/items`);
      const data = await res.json();
      setItems(data);
    } catch (err) {
      showAlert('ไม่สามารถโหลดรายการอุปกรณ์ได้', 'danger');
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch(`${API_BASE}/logs`);
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      showAlert('ไม่สามารถโหลดประวัติการยืมได้', 'danger');
    }
  };

  const showAlert = (message, type = 'success') => {
    setAlert({ show: true, message, type });
    setTimeout(() => setAlert({ show: false, message: '', type: '' }), 3000);
  };

  const handleBorrowSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItemId || !borrowerName) {
      showAlert('กรุณากรอกข้อมูลให้ครบถ้วน', 'warning');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/borrow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: Number(selectedItemId), borrowerName })
      });
      const data = await res.json();

      if (!res.ok) {
        showAlert(data.message, 'danger');
        return;
      }

      showAlert(data.message, 'success');
      setSelectedItemId('');
      setBorrowerName('');
      fetchItems();
      fetchLogs();
    } catch (err) {
      showAlert('เกิดข้อผิดพลาดในการส่งข้อมูล', 'danger');
    }
  };

  const handleReturn = async (logId) => {
    try {
      const res = await fetch(`${API_BASE}/return/${logId}`, {
        method: 'PUT'
      });
      const data = await res.json();

      if (!res.ok) {
        showAlert(data.message, 'danger');
        return;
      }

      showAlert(data.message, 'success');
      fetchItems();
      fetchLogs();
    } catch (err) {
      showAlert('เกิดข้อผิดพลาดในการคืนอุปกรณ์', 'danger');
    }
  };

  // Filter & Search Items
  const filteredItems = items.filter(item => {
    const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Filter Logs
  const filteredLogs = logs.filter(log => {
    if (logFilter === 'BORROWED') return log.status === 'BORROWED';
    if (logFilter === 'RETURNED') return log.status === 'RETURNED';
    return true;
  });

  // Summary Stats
  const totalItemsCount = items.reduce((acc, curr) => acc + curr.totalQty, 0);
  const availableItemsCount = items.reduce((acc, curr) => acc + curr.availableQty, 0);
  const activeBorrowCount = logs.filter(l => l.status === 'BORROWED').length;

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="p-4 mb-4 bg-primary text-white rounded shadow-sm">
        <h2>📦 ระบบยืม-คืนอุปกรณ์สำนักงาน (Office Lending System)</h2>
        <p className="mb-0">จัดการการยืม อุปกรณ์ IT และเครื่องใช้ในสำนักงานอย่างเป็นระบบ</p>
      </div>

      {/* Alert */}
      {alert.show && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`} role="alert">
          {alert.message}
        </div>
      )}

      {/* Stats Dashboard */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card text-white bg-info shadow-sm">
            <div className="card-body">
              <h6 className="card-title">จำนวนอุปกรณ์ทั้งหมด</h6>
              <h3 className="card-text">{totalItemsCount} ชิ้น</h3>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card text-white bg-success shadow-sm">
            <div className="card-body">
              <h6 className="card-title">พร้อมใช้งานในสต็อก</h6>
              <h3 className="card-text">{availableItemsCount} ชิ้น</h3>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card text-white bg-warning shadow-sm">
            <div className="card-body text-dark">
              <h6 className="card-title">กำลังถูกยืมอยู่</h6>
              <h3 className="card-text">{activeBorrowCount} รายการ</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Category Filter */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4>รายการอุปกรณ์</h4>
        <div className="d-flex gap-2">
          <input
            type="text"
            className="form-control"
            placeholder="ค้นหาชื่ออุปกรณ์..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          <select
            className="form-select w-auto"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">หมวดหมู่ทั้งหมด</option>
            <option value="IT">IT</option>
            <option value="AV">AV</option>
            <option value="Office">Office</option>
          </select>
        </div>
      </div>

      {/* 1. Item Cards */}
      <div className="row g-3 mb-4">
        {filteredItems.length === 0 ? (
          <div className="col-12 text-center text-muted py-4">ไม่พบอุปกรณ์ที่ค้นหา</div>
        ) : (
          filteredItems.map(item => (
            <div key={item.id} className="col-md-3">
              <div className="card h-100 shadow-sm border-0">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-secondary">{item.category}</span>
                    {item.availableQty > 0 ? (
                      <span className="badge bg-success">พร้อมยืม ({item.availableQty})</span>
                    ) : (
                      <span className="badge bg-danger">ของหมด</span>
                    )}
                  </div>
                  <h6 className="card-title fw-bold mb-3">{item.name}</h6>
                  <p className="card-text text-muted small mb-0">
                    สต็อกทั้งหมด: {item.totalQty} ชิ้น
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 2. Borrow Form */}
      <div className="card shadow-sm mb-4">
        <div className="card-header bg-light">
          <h5 className="mb-0">📝 ฟอร์มขอยืมอุปกรณ์</h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleBorrowSubmit} className="row g-3">
            <div className="col-md-5">
              <label className="form-label">เลือกอุปกรณ์</label>
              <select
                className="form-select"
                value={selectedItemId}
                onChange={e => setSelectedItemId(e.target.value)}
                required
              >
                <option value="">-- เลือกอุปกรณ์ --</option>
                {items.map(item => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={item.availableQty <= 0}
                  >
                    {item.name} [{item.category}] {item.availableQty <= 0 ? '(ของหมด)' : `(เหลือ ${item.availableQty})`}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-5">
              <label className="form-label">ชื่อผู้ยืม</label>
              <input
                type="text"
                className="form-control"
                placeholder="ระบุชื่อ-นามสกุล"
                value={borrowerName}
                onChange={e => setBorrowerName(e.target.value)}
                required
              />
            </div>

            <div className="col-md-2 d-flex align-items-end">
              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={!selectedItemId || items.find(i => i.id === Number(selectedItemId))?.availableQty <= 0}
              >
                ยืมอุปกรณ์
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 3. History Table */}
      <div className="card shadow-sm">
        <div className="card-header bg-light d-flex justify-content-between align-items-center">
          <h5 className="mb-0">📋 ประวัติการยืม-คืน</h5>
          <div className="btn-group btn-group-sm">
            <button
              className={`btn ${logFilter === 'ALL' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setLogFilter('ALL')}
            >
              ทั้งหมด
            </button>
            <button
              className={`btn ${logFilter === 'BORROWED' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setLogFilter('BORROWED')}
            >
              กำลังยืม
            </button>
            <button
              className={`btn ${logFilter === 'RETURNED' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setLogFilter('RETURNED')}
            >
              คืนแล้ว
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>ID Log</th>
                <th>อุปกรณ์</th>
                <th>ผู้ยืม</th>
                <th>วันที่ยืม</th>
                <th>วันที่คืน</th>
                <th>สถานะ</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-4 text-muted">
                    ไม่พบรายการ
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id}>
                    <td>#{log.id}</td>
                    <td className="fw-bold">{log.itemName}</td>
                    <td>{log.borrowerName}</td>
                    <td>{log.borrowDate}</td>
                    <td>{log.returnDate || '-'}</td>
                    <td>
                      {log.status === 'BORROWED' ? (
                        <span className="badge bg-warning text-dark">กำลังยืม (BORROWED)</span>
                      ) : (
                        <span className="badge bg-success">คืนแล้ว (RETURNED)</span>
                      )}
                    </td>
                    <td>
                      {log.status === 'BORROWED' && (
                        <button
                          className="btn btn-sm btn-outline-success"
                          onClick={() => handleReturn(log.id)}
                        >
                          คืนอุปกรณ์
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default App;