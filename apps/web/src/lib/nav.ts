import { BarChart3, BedDouble, CalendarPlus, ClipboardList, Globe, Hotel, LayoutDashboard, Percent, UserCog, Users, type LucideIcon } from "lucide-react";

export type NavItem = { label: string; href: string; ready?: boolean };
export type NavGroup = { label: string; icon: LucideIcon; href?: string; ready?: boolean; items?: NavItem[] };

// Mirrors the QloApps admin menu. Items marked ready are implemented workflows.
export const NAV: NavGroup[] = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/", ready: true },
  { label: "Hotel Reservation System", icon: Hotel, items: [
    { label: "Book Now", href: "/reservations/new", ready: true },
    { label: "Manage Hotel", href: "/hotel" },
    { label: "Property Types", href: "/property-types" },
    { label: "Amenities", href: "/amenities" },
    { label: "Order Refund Rules", href: "/refund-rules" },
    { label: "Order Refund Requests", href: "/refund-requests" },
    { label: "General Settings", href: "/settings" }
  ] },
  { label: "Catalog", icon: BedDouble, items: [
    { label: "Manage Room Types & Rooms", href: "/rooms", ready: true },
    { label: "Features", href: "/features" }
  ] },
  { label: "Orders", icon: CalendarPlus, items: [
    { label: "Bookings", href: "/reservations", ready: true },
    { label: "Invoices", href: "/invoices" },
    { label: "Payment Receipts", href: "/payments" },
    { label: "Credit Slips", href: "/credit-slips" },
    { label: "Room Statuses", href: "/room-statuses" },
    { label: "Order Statuses", href: "/order-statuses" }
  ] },
  { label: "Customers", icon: Users, items: [
    { label: "Guests", href: "/guests", ready: true },
    { label: "Addresses", href: "/addresses" },
    { label: "Groups", href: "/groups" },
    { label: "Customer Service", href: "/customer-service" }
  ] },
  { label: "Price Rules", icon: Percent, items: [
    { label: "Cart Rules", href: "/cart-rules" },
    { label: "Catalog Price Rules", href: "/price-rules" }
  ] },
  { label: "Operations", icon: ClipboardList, items: [
    { label: "Housekeeping", href: "/housekeeping" },
    { label: "Restaurant", href: "/restaurant" },
    { label: "Tasks", href: "/operations" }
  ] },
  { label: "Localization", icon: Globe, items: [
    { label: "Currencies", href: "/currencies" },
    { label: "Taxes", href: "/taxes" },
    { label: "Languages", href: "/languages" }
  ] },
  { label: "Administration", icon: UserCog, items: [
    { label: "Employees", href: "/employees" },
    { label: "Roles & Permissions", href: "/roles" }
  ] },
  { label: "Stats & Reports", icon: BarChart3, href: "/reports" }
];

export const ALL_ITEMS: NavItem[] = NAV.flatMap((g) => (g.items ? g.items : g.href ? [{ label: g.label, href: g.href, ready: g.ready }] : []));
export const titleFor = (path: string) => ALL_ITEMS.find((i) => i.href === path)?.label;
