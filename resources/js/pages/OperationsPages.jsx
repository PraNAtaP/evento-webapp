import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Navigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatRupiah } from "../utils/formatters";
import VendorPayoutModal from "../components/invoice/VendorPayoutModal";
import ClientInvoiceModal from "../components/invoice/ClientInvoiceModal";

const card = "rounded-2xl border border-[#E8E2D7] bg-white p-5";
const action = "rounded-lg border border-[#E8E2D7] px-3 py-2 text-sm font-semibold text-[#46584B] hover:bg-[#FAF6F0] disabled:opacity-50";
const stages = { done: "Selesai", completed: "Selesai", cancelled: "Dibatalkan", rejected: "Ditolak" };
const offerStates = { accepted: "Diterima", pending: "Menunggu jawaban", cancelled: "Dibatalkan", rejected: "Ditolak" };

function usePageData(path, params) {
    return useQuery({
        queryKey: [path, params],
        queryFn: async ({ signal }) => (await api.get(path, { params, signal })).data,
    });
}

function Results({ query, children }) {
    if (query.isPending) return <p role="status">Memuat data…</p>;
    if (query.isError) return <button type="button" className={action} onClick={() => query.refetch()}>Gagal memuat. Coba lagi</button>;
    return children(query.data);
}

function Pagination({ result, onPage }) {
    if (result.last_page < 2) return null;
    return (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm">
            <button type="button" className={action} disabled={result.current_page <= 1} onClick={() => onPage(result.current_page - 1)}>Sebelumnya</button>
            <span>Halaman {result.current_page} dari {result.last_page}</span>
            <button type="button" className={action} disabled={result.current_page >= result.last_page} onClick={() => onPage(result.current_page + 1)}>Berikutnya</button>
        </div>
    );
}

function PayoutDetails({ assignment, onVoucher }) {
    if (assignment.payout_status !== "paid") return <span className="text-[#738075]">Belum dicairkan</span>;
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-emerald-800">
                Honor cair{assignment.payout_nominal != null && ` · ${formatRupiah(assignment.payout_nominal)}`}
            </span>
            {assignment.payout_at && <span>{formatDate(assignment.payout_at)}</span>}
            <button type="button" className={action} onClick={() => onVoucher(assignment.id)}>Lihat voucher</button>
        </div>
    );
}

export function ReviewInboxPage() {
    const { user } = useAuth();
    const [page, setPage] = useState(1);
    const reviews = usePageData("/reviews/inbox", { page });
    const title = user.role === "client" ? "Ulasan Saya" : "Ulasan dari Klien";

    return (
        <section className="mx-auto max-w-5xl space-y-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <Results query={reviews}>{result => (
                <>
                    {result.data.length === 0 && <p className={card}>Belum ada ulasan.</p>}
                    {result.data.map(review => (
                        <article key={review.id} className={card}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <h3 className="font-bold">{review.event?.event_name}</h3>
                                    <p className="text-sm text-[#556056]">
                                        {user.role === "client" ? (review.vendor?.business_name ?? "Tim EO") : review.client?.name}
                                        {" · "}{formatDate(review.created_at)}
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                                    <Star className="h-4 w-4 fill-amber-300 text-amber-700" aria-hidden="true" />
                                    {review.rating}/5
                                </span>
                            </div>
                            {review.comment && <p className="mt-3 whitespace-pre-wrap break-words text-sm">{review.comment}</p>}
                        </article>
                    ))}
                    <Pagination result={result} onPage={setPage} />
                </>
            )}</Results>
        </section>
    );
}

export function VendorHistoryPage() {
    const [page, setPage] = useState(1);
    const [voucher, setVoucher] = useState(null);
    const history = usePageData("/vendor/job-history", { page });

    return (
        <section className="mx-auto max-w-5xl space-y-4">
            <h2 className="text-xl font-bold">Riwayat Pekerjaan</h2>
            <Results query={history}>{({ history: result, summary }) => (
                <>
                    <p className={card}>Total honor cair <strong>{formatRupiah(summary.paid_total)}</strong> dari {summary.paid_count} penugasan.</p>
                    {result.data.length === 0 && <p className={card}>Belum ada riwayat pekerjaan.</p>}
                    {result.data.map(job => (
                        <article key={job.id} className={`${card} space-y-2 text-sm`}>
                            <h3 className="text-base font-bold">{job.event?.event_name}</h3>
                            <p>{job.package_name ?? job.package?.package_name ?? "Paket vendor"} · {formatDate(job.event?.event_date)}</p>
                            <p>{stages[job.event?.kanban_status] ?? "Pekerjaan berjalan"}</p>
                            <PayoutDetails assignment={job} onVoucher={setVoucher} />
                        </article>
                    ))}
                    <Pagination result={result} onPage={setPage} />
                </>
            )}</Results>
            {voucher && <VendorPayoutModal assignmentId={voucher} onClose={() => setVoucher(null)} />}
        </section>
    );
}

export function EventHistoryPage() {
    const [page, setPage] = useState(1);
    const [voucher, setVoucher] = useState(null);
    const [invoice, setInvoice] = useState(null);
    const history = usePageData("/admin/event-history", { page });
    return (
        <section className="mx-auto max-w-5xl space-y-4">
            <h2 className="text-xl font-bold">Riwayat Acara</h2>
            <Results query={history}>{result => (
                <>
                    {result.data.length === 0 && <p className={card}>Belum ada riwayat acara.</p>}
                    {result.data.map(event => (
                        <details key={event.id} className={card}>
                            <summary className="cursor-pointer font-bold">
                                {event.event_name} · {stages[event.kanban_status]}
                            </summary>
                            <p className="mt-3 text-sm">{event.client?.name} · {formatDate(event.event_date)}</p>
                            <h3 className="mt-4 font-bold">Vendor dan pencairan</h3>
                            {event.vendor_assignments.length === 0 && <p className="text-sm">Belum ada penugasan.</p>}
                            {event.vendor_assignments.map(assignment => (
                                <div key={assignment.id} className="border-b border-[#E8E2D7] py-2 text-sm">
                                    <p>{assignment.vendor?.business_name} · {assignment.package_name} · {offerStates[assignment.eo_offer_status] ?? assignment.eo_offer_status}</p>
                                    <PayoutDetails assignment={assignment} onVoucher={setVoucher} />
                                </div>
                            ))}
                            <h3 className="mt-4 font-bold">Pembayaran klien</h3>
                            {event.payments.length === 0 && <p className="text-sm">Belum ada tagihan.</p>}
                            {event.payments.map(payment => (
                                <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D7] py-2 text-sm">
                                    <p>{payment.payment_type === "dp" ? "DP" : "Pelunasan"} · {formatRupiah(payment.nominal)} · {{ paid: "Lunas", unpaid: "Belum lunas", pending_verification: "Menunggu verifikasi" }[payment.status] ?? payment.status}</p>
                                    <button type="button" className={action} onClick={() => setInvoice(payment.id)}>Lihat dokumen</button>
                                </div>
                            ))}
                        </details>
                    ))}
                    <Pagination result={result} onPage={setPage} />
                </>
            )}</Results>
            {voucher && <VendorPayoutModal assignmentId={voucher} onClose={() => setVoucher(null)} />}
            {invoice && <ClientInvoiceModal paymentId={invoice} onClose={() => setInvoice(null)} />}
        </section>
    );
}

export function CashSummaryPage() {
    const [incomePage, setIncomePage] = useState(1);
    const [expensePage, setExpensePage] = useState(1);
    const cash = usePageData("/admin/cash-summary", { income_page: incomePage, expense_page: expensePage });
    return (
        <section className="mx-auto max-w-6xl space-y-4">
            <h2 className="text-xl font-bold">Rekap Kas</h2>
            <p className="text-sm text-[#556056]">Seluruh pembayaran klien yang sudah diverifikasi dan honor vendor yang sudah dicairkan di EVENTO.</p>
            <Results query={cash}>{({ summary, income, expense }) => (
                <>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {[["Uang masuk", summary.income], ["Uang keluar", summary.expense], ["Selisih", summary.net]].map(([label, amount]) => (
                            <div key={label} className={card}><p>{label}</p><strong className="text-xl">{formatRupiah(amount)}</strong></div>
                        ))}
                    </div>
                    <div className="grid items-start gap-3 lg:grid-cols-2">
                        {[
                            { title: "Pembayaran klien", result: income, onPage: setIncomePage, isIncome: true },
                            { title: "Pencairan vendor", result: expense, onPage: setExpensePage, isIncome: false },
                        ].map(({ title, result, onPage, isIncome }) => (
                            <section key={title} className={card}>
                                <h3 className="mb-2 font-bold">{title}</h3>
                                {result.data.length === 0 && <p className="text-sm">Belum ada transaksi.</p>}
                                {result.data.map(row => (
                                    <div key={row.id} className="flex flex-wrap justify-between gap-2 border-b border-[#E8E2D7] py-2 text-sm">
                                        <div>
                                            <p>{row.event?.event_name}</p>
                                            <p className="text-[#556056]">{isIncome ? (row.payment_type === "dp" ? "DP" : "Pelunasan") : row.vendor?.business_name} · {formatDate(isIncome ? row.verified_at : row.payout_at)}</p>
                                        </div>
                                        <strong>{!isIncome && row.payout_nominal == null ? "Nominal belum tercatat" : formatRupiah(isIncome ? row.nominal : row.payout_nominal)}</strong>
                                    </div>
                                ))}
                                <Pagination result={result} onPage={onPage} />
                            </section>
                        ))}
                    </div>
                </>
            )}</Results>
        </section>
    );
}

export function VendorApprovalPage() {
    const { user, refreshUser, logout } = useAuth();
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState(false);
    const vendor = user.vendor;
    if (vendor?.status === "approved" && vendor.is_active !== false) return <Navigate to="/vendor/dashboard" replace />;

    return (
        <main className="mx-auto max-w-xl p-6 pt-16">
            <section className={`${card} space-y-4`}>
                <h1 className="text-xl font-bold">
                    {vendor?.status === "rejected" ? "Pendaftaran Vendor ditolak" : vendor?.status === "approved" ? "Akun Vendor sedang nonaktif" : "Menunggu persetujuan EO"}
                </h1>
                <p className="text-sm text-[#556056]">{vendor?.rejection_reason || "Tim EO akan meninjau akun Vendor sebelum dashboard dapat dibuka."}</p>
                {error && <p role="alert" className="text-sm text-red-800">Status belum bisa diperiksa. Coba lagi.</p>}
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={action} disabled={checking} onClick={async () => {
                        setChecking(true);
                        setError(!(await refreshUser()));
                        setChecking(false);
                    }}>{checking ? "Memeriksa…" : "Cek status"}</button>
                    <button type="button" className={action} onClick={logout}>Keluar</button>
                </div>
            </section>
        </main>
    );
}
