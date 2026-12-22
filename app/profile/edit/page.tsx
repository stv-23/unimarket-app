"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import Avatar from "@/components/ui/Avatar";
import { IconArrowLeft, IconImage } from "@/components/ui/Icons";

export default function EditProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, setUser } = useAuth();

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    university: "",
    birthDate: "",
    profilePicture: "",
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth/login?redirect=/profile/edit");
      return;
    }

    if (user) {
      const formattedDate = user.birthDate
        ? new Date(user.birthDate).toISOString().split("T")[0]
        : "";
      setFormData({
        name: user.name || "",
        bio: user.bio || "",
        university: user.university || "",
        birthDate: formattedDate,
        profilePicture: user.profilePicture || "",
      });
      if (user.profilePicture) {
        setPreviewUrl(user.profilePicture);
      }
    }
  }, [authLoading, user, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Formato no soportado. Usa JPG, PNG, WEBP o GIF.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen debe ser menor a 5 MB.");
      return;
    }

    setSelectedImage(file);
    setError("");

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    let profilePictureUrl = formData.profilePicture;

    if (selectedImage) {
      setUploading(true);
      try {
        const imageFormData = new FormData();
        imageFormData.append("image", selectedImage);

        const uploadRes = await fetch("/api/upload/profile-picture", {
          method: "POST",
          body: imageFormData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          setError(uploadData.error || "Error al subir la imagen");
          setSaving(false);
          setUploading(false);
          return;
        }
        profilePictureUrl = uploadData.url;
      } catch {
        setError("Error de conexión al subir la imagen");
        setSaving(false);
        setUploading(false);
        return;
      } finally {
        setUploading(false);
      }
    }

    try {
      const res = await fetch("/api/user/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          bio: formData.bio.trim() || null,
          university: formData.university.trim() || null,
          birthDate: formData.birthDate || null,
          profilePicture: profilePictureUrl || null,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        toast.success("Perfil actualizado correctamente");
        router.push("/profile");
      } else {
        setError(data.error || data.message || "Error al actualizar perfil");
      }
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="max-w-lg mx-auto px-4 py-12">
        <div className="h-96 bg-card border border-border rounded-2xl animate-pulse" />
      </main>
    );
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-10 min-h-[calc(100vh-64px)]">
      <Link
        href="/profile"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <IconArrowLeft className="w-4 h-4" />
        Volver al Perfil
      </Link>

      <h1 className="text-3xl font-extrabold text-foreground mb-6 tracking-tight">
        Editar Perfil
      </h1>

      <form
        onSubmit={handleSubmit}
        className="bg-card p-6 sm:p-8 rounded-2xl shadow-xl border border-border space-y-5"
      >
        {error && (
          <div className="bg-destructive/10 border border-destructive/30 p-3.5 rounded-xl text-sm text-destructive font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Foto de Perfil</label>
          <div className="flex items-center gap-5">
            <Avatar name={formData.name || user.name} src={previewUrl || null} size="lg" />
            <div>
              <input
                type="file"
                id="profile-picture"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageChange}
                className="hidden"
              />
              <label
                htmlFor="profile-picture"
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 border border-border rounded-xl text-sm font-medium text-foreground bg-secondary hover:bg-slate-700 transition-colors"
              >
                <IconImage className="w-4 h-4" />
                {selectedImage ? "Cambiar Imagen" : "Seleccionar Imagen"}
              </label>
              <p className="mt-1.5 text-xs text-muted-foreground">JPG, PNG, WEBP o GIF (máx. 5 MB)</p>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">
            Nombre Completo
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            autoCapitalize="words"
            required
            minLength={2}
            maxLength={80}
            value={formData.name}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            Correo Electrónico (no editable)
          </label>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            disabled
            value={user.email}
            className="w-full px-3.5 py-2.5 bg-muted/50 border border-border rounded-xl text-muted-foreground text-sm cursor-not-allowed"
          />
        </div>

        <div>
          <label htmlFor="university" className="block text-sm font-medium text-foreground mb-1">
            Universidad / Instituto
          </label>
          <input
            id="university"
            name="university"
            type="text"
            autoComplete="organization"
            autoCapitalize="words"
            maxLength={120}
            placeholder="Ej: Universidad Nacional"
            value={formData.university}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="birthDate" className="block text-sm font-medium text-foreground mb-1">
            Fecha de Nacimiento
          </label>
          <input
            id="birthDate"
            name="birthDate"
            type="date"
            value={formData.birthDate}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">Debes ser mayor de 18 años.</p>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="bio" className="block text-sm font-medium text-foreground">
              Biografía
            </label>
            <span className="text-xs text-muted-foreground">{formData.bio.length}/500</span>
          </div>
          <textarea
            id="bio"
            name="bio"
            rows={3}
            maxLength={500}
            placeholder="Cuéntanos sobre tu carrera o qué sueles vender..."
            value={formData.bio}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full py-2.5 px-4 border border-border rounded-xl text-sm font-medium text-foreground bg-secondary hover:bg-slate-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full py-2.5 px-4 rounded-xl shadow-lg shadow-blue-950/40 text-sm font-bold text-primary-foreground bg-primary hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {uploading ? "Subiendo foto..." : saving ? "Guardando..." : "Guardar Cambios"}
          </button>
        </div>
      </form>
    </main>
  );
}
