"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PWAStatus } from "@/components/pwa-status"
import { BudgetManager } from "@/components/budget-manager"
import {
  ArrowLeft,
  Plus,
  Trash2,
  Download,
  Edit,
  Settings,
  DollarSign,
  Tag,
  BookTemplate as Template,
} from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"
import { addCategory, updateCategory, deleteCategory } from "@/lib/db/operations"
import type { ExpenseTemplate, ProviderAlias } from "@/lib/types"
import Link from "next/link"

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export default function ConfigPage() {
  const {
    settings,
    categories,
    templates,
    aliases,
    loadCategories,
    loadTemplates,
    loadAliases,
    saveSettings,
    addTemplate,
    editTemplate,
    removeTemplate,
    addAlias,
    editAlias,
    removeAlias,
  } = useExpenseStore()

  const [usuario, setUsuario] = React.useState("")
  const [activeSection, setActiveSection] = React.useState<"categories" | "aliases" | "templates" | "budgets" | "app">(
    "categories",
  )

  // Category management
  const [newCategory, setNewCategory] = React.useState("")
  const [newSubcategory, setNewSubcategory] = React.useState("")
  const [selectedCategoryId, setSelectedCategoryId] = React.useState("")

  // Template management
  const [showTemplateForm, setShowTemplateForm] = React.useState(false)
  const [editingTemplate, setEditingTemplate] = React.useState<ExpenseTemplate | null>(null)
  const [templateForm, setTemplateForm] = React.useState({
    nombre: "",
    categoria: "",
    subcategoria: "",
    metodo_pago: "",
    etiquetas: "",
    moneda: "MXN" as const,
    tipo_default: "personal" as const,
  })

  // Alias management
  const [showAliasForm, setShowAliasForm] = React.useState(false)
  const [editingAlias, setEditingAlias] = React.useState<ProviderAlias | null>(null)
  const [aliasForm, setAliasForm] = React.useState({
    texto: "",
    categoria: "",
    subcategoria: "",
  })

  // PWA installation
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = React.useState(false)
  const [isInstalled, setIsInstalled] = React.useState(false)
  const [showBudgetManager, setShowBudgetManager] = React.useState(false)

  React.useEffect(() => {
    if (settings) {
      setUsuario(settings.usuario)
    }
    loadTemplates()
    loadAliases()
  }, [settings, loadTemplates, loadAliases])

  React.useEffect(() => {
    const checkInstalled = () => {
      const isStandalone = window.matchMedia("(display-mode: standalone)").matches
      const isInWebAppiOS = (window.navigator as any).standalone === true
      return isStandalone || isInWebAppiOS
    }

    if (checkInstalled()) {
      setIsInstalled(true)
      return
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      const promptEvent = e as BeforeInstallPromptEvent
      setDeferredPrompt(promptEvent)
      setIsInstallable(true)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const handleSaveUser = async () => {
    try {
      await saveSettings({ usuario })
    } catch (error) {
      console.error("Error saving user:", error)
    }
  }

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return

    try {
      await addCategory({
        categoria: newCategory.trim(),
        subcategorias: [],
        usuario: usuario || "default",
        updated_at: new Date().toISOString(),
      })
      setNewCategory("")
      await loadCategories()
    } catch (error) {
      console.error("Error adding category:", error)
    }
  }

  const handleAddSubcategory = async () => {
    if (!newSubcategory.trim() || !selectedCategoryId) return

    try {
      const category = categories.find((c) => c.id === selectedCategoryId)
      if (category) {
        const updatedSubcategories = [...category.subcategorias, newSubcategory.trim()]
        await updateCategory(selectedCategoryId, {
          subcategorias: updatedSubcategories,
          updated_at: new Date().toISOString(),
        })
        setNewSubcategory("")
        setSelectedCategoryId("")
        await loadCategories()
      }
    } catch (error) {
      console.error("Error adding subcategory:", error)
    }
  }

  const handleDeleteCategory = async (categoryId: string) => {
    if (confirm("¿Estás seguro de que quieres eliminar esta categoría?")) {
      try {
        await deleteCategory(categoryId)
        await loadCategories()
      } catch (error) {
        console.error("Error deleting category:", error)
      }
    }
  }

  const handleTemplateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const templateData = {
        ...templateForm,
        etiquetas: templateForm.etiquetas
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        usuario: usuario || "default",
      }

      if (editingTemplate) {
        await editTemplate(editingTemplate.id, templateData)
      } else {
        await addTemplate(templateData)
      }

      setTemplateForm({
        nombre: "",
        categoria: "",
        subcategoria: "",
        metodo_pago: "",
        etiquetas: "",
        moneda: "MXN",
        tipo_default: "personal",
      })
      setShowTemplateForm(false)
      setEditingTemplate(null)
    } catch (error) {
      console.error("Error saving template:", error)
    }
  }

  const handleEditTemplate = (template: ExpenseTemplate) => {
    setEditingTemplate(template)
    setTemplateForm({
      nombre: template.nombre,
      categoria: template.categoria,
      subcategoria: template.subcategoria,
      metodo_pago: template.metodo_pago,
      etiquetas: template.etiquetas.join(", "),
      moneda: template.moneda,
      tipo_default: template.tipo_default,
    })
    setShowTemplateForm(true)
  }

  const handleAliasSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const aliasData = {
        ...aliasForm,
        usuario: usuario || "default",
      }

      if (editingAlias) {
        await editAlias(editingAlias.id, aliasData)
      } else {
        await addAlias(aliasData)
      }

      setAliasForm({
        texto: "",
        categoria: "",
        subcategoria: "",
      })
      setShowAliasForm(false)
      setEditingAlias(null)
    } catch (error) {
      console.error("Error saving alias:", error)
    }
  }

  const handleEditAlias = (alias: ProviderAlias) => {
    setEditingAlias(alias)
    setAliasForm({
      texto: alias.texto,
      categoria: alias.categoria,
      subcategoria: alias.subcategoria,
    })
    setShowAliasForm(true)
  }

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const { outcome } = await deferredPrompt.userChoice
        if (outcome === "accepted") {
          setIsInstalled(true)
        }
        setDeferredPrompt(null)
        setIsInstallable(false)
      } catch (error) {
        console.error("Error installing app:", error)
      }
    }
  }

  if (showBudgetManager) {
    return <BudgetManager onClose={() => setShowBudgetManager(false)} />
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Configuración</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={activeSection === "categories" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSection("categories")}
          >
            <Tag className="h-4 w-4 mr-2" />
            Categorías
          </Button>
          <Button
            variant={activeSection === "aliases" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSection("aliases")}
          >
            <Settings className="h-4 w-4 mr-2" />
            Alias
          </Button>
          <Button
            variant={activeSection === "templates" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSection("templates")}
          >
            <Template className="h-4 w-4 mr-2" />
            Plantillas
          </Button>
          <Button
            variant={activeSection === "budgets" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSection("budgets")}
          >
            <DollarSign className="h-4 w-4 mr-2" />
            Presupuestos
          </Button>
          <Button
            variant={activeSection === "app" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSection("app")}
          >
            <Download className="h-4 w-4 mr-2" />
            App
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Usuario</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="usuario">Nombre de Usuario</Label>
              <Input
                id="usuario"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="Ingresa tu nombre"
              />
            </div>
            <Button onClick={handleSaveUser} className="w-full">
              Guardar Usuario
            </Button>
          </CardContent>
        </Card>

        {activeSection === "categories" && (
          <Card>
            <CardHeader>
              <CardTitle>Categorías</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newCategory">Nueva Categoría</Label>
                <div className="flex gap-2">
                  <Input
                    id="newCategory"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Nombre de la categoría"
                  />
                  <Button onClick={handleAddCategory} size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {categories.map((category) => (
                  <div key={category.id} className="border rounded-md p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{category.categoria}</h4>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteCategory(category.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {category.subcategorias.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {category.subcategorias.map((sub, index) => (
                            <span key={index} className="px-2 py-1 bg-secondary rounded-sm">
                              {sub}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span>Sin subcategorías</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label htmlFor="newSubcategory">Agregar Subcategoría</Label>
                <div className="space-y-2">
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="">Seleccionar categoría</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.categoria}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <Input
                      id="newSubcategory"
                      value={newSubcategory}
                      onChange={(e) => setNewSubcategory(e.target.value)}
                      placeholder="Nombre de la subcategoría"
                    />
                    <Button onClick={handleAddSubcategory} size="sm" disabled={!selectedCategoryId}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeSection === "templates" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Plantillas de Gasto
                <Button onClick={() => setShowTemplateForm(true)} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {showTemplateForm ? (
                <form onSubmit={handleTemplateSubmit} className="space-y-4">
                  <Input
                    placeholder="Nombre de la plantilla"
                    value={templateForm.nombre}
                    onChange={(e) => setTemplateForm((prev) => ({ ...prev, nombre: e.target.value }))}
                    required
                  />
                  <select
                    value={templateForm.categoria}
                    onChange={(e) =>
                      setTemplateForm((prev) => ({ ...prev, categoria: e.target.value, subcategoria: "" }))
                    }
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Seleccionar categoría</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.categoria}>
                        {cat.categoria}
                      </option>
                    ))}
                  </select>
                  {templateForm.categoria && (
                    <select
                      value={templateForm.subcategoria}
                      onChange={(e) => setTemplateForm((prev) => ({ ...prev, subcategoria: e.target.value }))}
                      className="w-full p-2 border rounded-md"
                    >
                      <option value="">Seleccionar subcategoría</option>
                      {categories
                        .find((cat) => cat.categoria === templateForm.categoria)
                        ?.subcategorias.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                    </select>
                  )}
                  <Input
                    placeholder="Método de pago"
                    value={templateForm.metodo_pago}
                    onChange={(e) => setTemplateForm((prev) => ({ ...prev, metodo_pago: e.target.value }))}
                    required
                  />
                  <Input
                    placeholder="Etiquetas (separadas por comas)"
                    value={templateForm.etiquetas}
                    onChange={(e) => setTemplateForm((prev) => ({ ...prev, etiquetas: e.target.value }))}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1">
                      {editingTemplate ? "Actualizar" : "Crear"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowTemplateForm(false)
                        setEditingTemplate(null)
                      }}
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  {templates.map((template) => (
                    <div key={template.id} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{template.nombre}</h4>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleEditTemplate(template)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => removeTemplate(template.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {template.categoria} → {template.subcategoria} • {template.metodo_pago}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeSection === "aliases" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Alias de Proveedores
                <Button onClick={() => setShowAliasForm(true)} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {showAliasForm ? (
                <form onSubmit={handleAliasSubmit} className="space-y-4">
                  <Input
                    placeholder="Texto del proveedor (ej: oxxo, pemex)"
                    value={aliasForm.texto}
                    onChange={(e) => setAliasForm((prev) => ({ ...prev, texto: e.target.value }))}
                    required
                  />
                  <select
                    value={aliasForm.categoria}
                    onChange={(e) => setAliasForm((prev) => ({ ...prev, categoria: e.target.value, subcategoria: "" }))}
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Seleccionar categoría</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.categoria}>
                        {cat.categoria}
                      </option>
                    ))}
                  </select>
                  {aliasForm.categoria && (
                    <select
                      value={aliasForm.subcategoria}
                      onChange={(e) => setAliasForm((prev) => ({ ...prev, subcategoria: e.target.value }))}
                      className="w-full p-2 border rounded-md"
                      required
                    >
                      <option value="">Seleccionar subcategoría</option>
                      {categories
                        .find((cat) => cat.categoria === aliasForm.categoria)
                        ?.subcategorias.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                    </select>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1">
                      {editingAlias ? "Actualizar" : "Crear"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowAliasForm(false)
                        setEditingAlias(null)
                      }}
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  {aliases.map((alias) => (
                    <div key={alias.id} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">"{alias.texto}"</h4>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleEditAlias(alias)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => removeAlias(alias.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        → {alias.categoria} → {alias.subcategoria}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeSection === "budgets" && (
          <Card>
            <CardHeader>
              <CardTitle>Presupuestos</CardTitle>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setShowBudgetManager(true)} className="w-full">
                <DollarSign className="h-4 w-4 mr-2" />
                Gestionar Presupuestos
              </Button>
            </CardContent>
          </Card>
        )}

        {activeSection === "app" && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Aplicación</CardTitle>
                <PWAStatus />
              </div>
            </CardHeader>
            <CardContent>
              {isInstalled ? (
                <div className="text-center py-4 space-y-2">
                  <p className="text-muted-foreground">La aplicación ya está instalada</p>
                  <p className="text-sm text-muted-foreground">Puedes acceder desde tu pantalla de inicio</p>
                </div>
              ) : isInstallable ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Instala la aplicación para acceso rápido y uso sin conexión
                  </p>
                  <Button onClick={handleInstallApp} className="w-full">
                    <Download className="h-4 w-4 mr-2" />
                    Instalar Aplicación
                  </Button>
                </div>
              ) : (
                <div className="text-center py-4 space-y-2">
                  <p className="text-muted-foreground">La instalación no está disponible</p>
                  <p className="text-sm text-muted-foreground">Usa Chrome, Edge o Safari para instalar la aplicación</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
