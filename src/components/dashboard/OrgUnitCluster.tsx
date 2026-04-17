import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Mail, Phone, MapPin, Pencil, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type OrgLevel = "pusat" | "provinsi" | "kabupaten" | "kecamatan" | "ranting";

interface OrgUnit {
  id: string;
  nama: string;
  level: OrgLevel;
  parent_id: string | null;
  deskripsi: string | null;
  alamat: string | null;
  email: string | null;
  telepon: string | null;
}

interface OrgUnitWithChildren extends OrgUnit {
  children?: OrgUnitWithChildren[];
  childCount?: number;
  memberCount?: number;
}

const LEVEL_COLORS: Record<OrgLevel, string> = {
  pusat: "border-primary/50 text-primary bg-primary/5",
  provinsi: "border-blue-500/50 text-blue-400 bg-blue-500/5",
  kabupaten: "border-purple-500/50 text-purple-400 bg-purple-500/5",
  kecamatan: "border-yellow-500/50 text-yellow-400 bg-yellow-500/5",
  ranting: "border-green-500/50 text-green-400 bg-green-500/5",
};

const LEVEL_ORDER: Record<OrgLevel, number> = {
  pusat: 0,
  provinsi: 1,
  kabupaten: 2,
  kecamatan: 3,
  ranting: 4,
};

interface OrgUnitClusterProps {
  units: OrgUnit[];
  memberCounts?: Record<string, number>;
  isAdmin: boolean;
  onEdit: (unit: OrgUnit) => void;
  onDelete: (unit: OrgUnit) => void;
  searchQuery?: string;
  filterLevel?: OrgLevel | "semua";
  filterParentId?: string | null;
}

// Build hierarchical tree from flat data
const buildTree = (
  units: OrgUnit[],
  parentId: string | null = null,
  memberCounts: Record<string, number> = {},
  searchQuery: string = "",
  filterLevel: OrgLevel | "semua" = "semua"
): OrgUnitWithChildren[] => {
  const children = units
    .filter((u) => u.parent_id === parentId)
    .filter((u) => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          u.nama.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.alamat?.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .filter((u) => (filterLevel === "semua" ? true : u.level === filterLevel))
    .sort((a, b) => a.nama.localeCompare(b.nama))
    .map((u) => ({
      ...u,
      memberCount: memberCounts[u.id] ?? 0,
      children: buildTree(units, u.id, memberCounts, searchQuery, filterLevel),
      childCount: units.filter((child) => child.parent_id === u.id).length,
    }));

  return children;
};

// Recursive node component
interface ClusterNodeProps {
  unit: OrgUnitWithChildren;
  depth: number;
  isAdmin: boolean;
  onEdit: (unit: OrgUnit) => void;
  onDelete: (unit: OrgUnit) => void;
}

const ClusterNode = ({ unit, depth, isAdmin, onEdit, onDelete }: ClusterNodeProps) => {
  const [expanded, setExpanded] = useState(depth < 2); // Auto-expand first 2 levels
  const hasChildren = (unit.children?.length ?? 0) > 0;

  return (
    <div className="space-y-0">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="group"
      >
        <div
          className={`flex items-start gap-3 p-4 rounded-lg border-l-4 transition-all hover:bg-muted/30 cursor-pointer ${
            LEVEL_COLORS[unit.level]
          }`}
          onClick={() => hasChildren && setExpanded(!expanded)}
          style={{ marginLeft: `${depth * 1.5}rem` }}
        >
          {/* Expand chevron */}
          <div className="w-6 flex items-center justify-center flex-shrink-0 mt-0.5">
            {hasChildren && (
              <motion.div
                animate={{ rotate: expanded ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronRight className="size-4" />
              </motion.div>
            )}
          </div>

          {/* Unit info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm text-foreground">{unit.nama}</h3>
                <Badge variant="outline" className={`text-[10px] uppercase whitespace-nowrap ${LEVEL_COLORS[unit.level]}`}>
                  {unit.level}
                </Badge>
              </div>
            </div>

            {unit.deskripsi && (
              <p className="text-xs text-muted-foreground mb-2 line-clamp-1">{unit.deskripsi}</p>
            )}

            {/* Contact info */}
            <div className="flex flex-col gap-1 text-xs text-muted-foreground mb-2">
              {unit.alamat && (
                <div className="flex items-start gap-1.5">
                  <MapPin className="size-3 shrink-0 mt-0.5" />
                  <span className="line-clamp-1">{unit.alamat}</span>
                </div>
              )}
              {unit.email && (
                <div className="flex items-center gap-1.5">
                  <Mail className="size-3 shrink-0" />
                  <a href={`mailto:${unit.email}`} className="truncate hover:text-primary">{unit.email}</a>
                </div>
              )}
              {unit.telepon && (
                <div className="flex items-center gap-1.5">
                  <Phone className="size-3 shrink-0" />
                  {unit.telepon}
                </div>
              )}
            </div>

            {/* Counters */}
            <div className="flex gap-4 text-xs">
              {(unit.memberCount ?? 0) > 0 && (
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Users className="size-3" />
                  <span>{unit.memberCount} anggota</span>
                </div>
              )}
              {hasChildren && (
                <div className="text-muted-foreground">
                  {unit.children?.length} sub-unit
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          {isAdmin && (
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="size-6 text-muted-foreground hover:text-foreground"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(unit);
                }}
              >
                <Pencil className="size-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-6 text-muted-foreground hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(unit);
                }}
              >
                <Trash2 className="size-3" />
              </Button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Children */}
      <AnimatePresence>
        {expanded && hasChildren && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="space-y-0 border-l border-border/30 ml-[3rem]">
              {unit.children?.map((child) => (
                <ClusterNode
                  key={child.id}
                  unit={child}
                  depth={depth + 1}
                  isAdmin={isAdmin}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const OrgUnitCluster = ({
  units,
  memberCounts = {},
  isAdmin,
  onEdit,
  onDelete,
  searchQuery = "",
  filterLevel = "semua",
  filterParentId = null,
}: OrgUnitClusterProps) => {
  // Build tree with search and filter
  const tree = useMemo(
    () =>
      buildTree(units, filterParentId, memberCounts, searchQuery, filterLevel),
    [units, memberCounts, searchQuery, filterLevel, filterParentId]
  );

  if (tree.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        {searchQuery || filterLevel !== "semua"
          ? "Tidak ada unit yang sesuai dengan filter."
          : "Belum ada data organisasi."}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tree.map((unit) => (
        <ClusterNode
          key={unit.id}
          unit={unit}
          depth={0}
          isAdmin={isAdmin}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};
