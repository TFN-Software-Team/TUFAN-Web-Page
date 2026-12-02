import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Edit, Trash2, X, ArrowUp, ArrowDown, HelpCircle, Sparkles, Clock } from 'lucide-react';
import { translateToEn } from '../utils/translator';

export default function AdminFaqPanel({ faqs = [], onSaveFaqs, onRequestConfirm, lastModified }) {
  const [showModal, setShowModal] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [form, setForm] = useState({ question: '', answer: '' });
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (faq = null) => {
    if (faq) {
      setEditingFaq(faq);
      setForm({ question: faq.question || '', answer: faq.answer || '' });
    } else {
      setEditingFaq(null);
      setForm({ question: '', answer: '' });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const question = form.question.trim();
    const answer = form.answer.trim();
    if (!question || !answer) return;

    setIsSaving(true);
    try {
      const updated = editingFaq
        ? faqs.map(item => (item.id === editingFaq.id ? { ...item, question, answer } : item))
        : [...faqs, { id: Date.now(), question, answer }];

      await onSaveFaqs(updated);
      // Canlı İngilizce çeviriyi önbelleğe al
      translateToEn(question);
      translateToEn(answer);

      setShowModal(false);
      setEditingFaq(null);
      setForm({ question: '', answer: '' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (faq) => {
    onRequestConfirm(`"${faq.question}" sorusunu silmek istediğinize emin misiniz?`, async () => {
      const updated = faqs.filter(item => item.id !== faq.id);
      await onSaveFaqs(updated);
    });
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length) return;
    const updated = [...faqs];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, moved);
    await onSaveFaqs(updated);
  };

  const modalNode = showModal ? (
    <div className="modal-overlay active" onClick={() => setShowModal(false)} style={{ zIndex: 1000 }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px', maxHeight: '88vh', overflowY: 'auto' }}>
        <button className="modal-close" onClick={() => setShowModal(false)}><X size={24} /></button>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.25rem' }}>
          {editingFaq ? 'Soruyu Güncelle' : 'Yeni Sıkça Sorulan Soru Ekle'}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Soru</label>
            <input
              type="text"
              className="form-input"
              required
              placeholder="Örn: Takıma hangi bölümlerden öğrenciler katılabilir?"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Cevap</label>
            <textarea
              className="form-textarea"
              required
              style={{ minHeight: '140px' }}
              placeholder="Sorunun açıklayıcı cevabını yazın..."
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={isSaving} style={{ width: '100%' }}>
            {isSaving ? 'Kaydediliyor...' : (editingFaq ? 'Güncelle' : 'Soruyu Kaydet')}
          </button>
        </form>
      </div>
    </div>
  ) : null;

  return (
    <div className="animate-fade-in">
      {modalNode && typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.5rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <HelpCircle size={22} style={{ color: 'var(--tfn-orange)' }} />
              <span>Sıkça Sorulan Sorular (S.S.S.)</span>
            </h2>
            {lastModified && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-secondary)', padding: '0.3rem 0.7rem', borderRadius: '999px', border: '1px solid var(--border-color)' }}>
                <Clock size={12} /> Son değişiklik: {lastModified}
              </span>
            )}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.5rem', fontSize: '0.78rem', color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.65rem', borderRadius: '999px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <Sparkles size={13} />
            <span>Canlı Çeviri Aktif: Eklediğiniz sorular İngilizce görünümde otomatik çevrilir</span>
          </div>
        </div>

        <button onClick={() => openModal()} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={16} /> Yeni Soru Ekle
        </button>
      </div>

      {faqs.length === 0 ? (
        <div style={{ padding: '2.25rem', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)' }}>
          <HelpCircle size={34} style={{ opacity: 0.4, marginBottom: '0.65rem' }} />
          <p style={{ margin: 0 }}>Henüz soru eklenmemiş. "Yeni Soru Ekle" butonuna tıklayarak ilk soruyu oluşturabilirsiniz.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {faqs.map((faq, idx) => (
            <div
              key={faq.id}
              style={{
                padding: '1.25rem',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.45rem' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: 'var(--tfn-orange)',
                    backgroundColor: 'rgba(255, 100, 10, 0.1)',
                    padding: '0.15rem 0.55rem',
                    borderRadius: '999px',
                    flexShrink: 0,
                  }}>
                    #{idx + 1}
                  </span>
                  <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--text-primary)' }}>{faq.question}</h3>
                </div>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                  {faq.answer}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginLeft: 'auto' }}>
                <button
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  className="btn-icon"
                  style={{ opacity: idx === 0 ? 0.3 : 1 }}
                  title="Yukarı Taşı"
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === faqs.length - 1}
                  className="btn-icon"
                  style={{ opacity: idx === faqs.length - 1 ? 0.3 : 1 }}
                  title="Aşağı Taşı"
                >
                  <ArrowDown size={16} />
                </button>
                <button onClick={() => openModal(faq)} className="btn-icon" style={{ color: 'var(--text-secondary)' }} title="Düzenle">
                  <Edit size={18} />
                </button>
                <button onClick={() => handleDelete(faq)} className="btn-icon" style={{ color: '#ef4444' }} title="Sil">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

