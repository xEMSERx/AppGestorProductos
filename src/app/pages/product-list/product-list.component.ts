import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../services/product.service';
import { CurrencyService } from '../../services/currency.service';
import { AuthService } from '../../services/auth.service';
import { CartService, CartItem } from '../../services/cart.service';
import { Product } from '../../models/product';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSidenavModule, MatDrawer } from '@angular/material/sidenav';
import { MatBadgeModule } from '@angular/material/badge';
import { RouterModule } from '@angular/router';
import { CustomCurrencyPipe } from '../../pipes/custom-currency.pipe';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSidenavModule, MatBadgeModule, RouterModule, CustomCurrencyPipe],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.css']
})
export class ProductListComponent implements OnInit {
  allProducts: Product[] = [];
  filteredProducts: Product[] = [];
  selectedProduct: Product | null = null;
  searchTerm = '';

  exchangeRate: number = 0;
  cartItems: CartItem[] = [];
  isLoading = false;
  hasError = false;
  errorMessage = '';

  public authService = inject(AuthService); // Público para usarlo en el HTML (*ngIf="authService.isAdmin()")
  public cartService = inject(CartService);
  private productService = inject(ProductService);
  private currencyService = inject(CurrencyService);

  ngOnInit(): void { // Si es ADMIN ve todo el inventario; si es CLIENTE ve solo catálogo comercial
    this.loadProducts();
    this.loadExchangeRate();

    this.cartService.items$.subscribe(items => {
      this.cartItems = items;
    });
  }

  loadExchangeRate(): void {
    this.currencyService.getExchangeRate().subscribe({
      next: (data) => {
        this.exchangeRate = data.venta;
      },
      error: (err) => console.error('Error al cargar cotización', err)
    });
  }

  loadProducts(): void {
    this.isLoading = true;
    this.hasError = false;
    this.errorMessage = '';

    this.productService.getProducts().subscribe({
      next: (data) => {
        this.allProducts = data;
        this.filterList();
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error al cargar productos', err);
        this.isLoading = false;
        this.hasError = true;
        this.errorMessage = 'No se pudo conectar con el servidor de datos.';
      }
    });
  }

  applyFilter(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.filterList();
  }

  private filterList(): void {
    if (!this.searchTerm) {
      this.filteredProducts = this.allProducts;
      return;
    }
    this.filteredProducts = this.allProducts.filter(p =>
      p.name.toLowerCase().includes(this.searchTerm) ||
      p.category.toLowerCase().includes(this.searchTerm)
    );
  }

  openDetail(product: Product, detailDrawer: MatDrawer, cartDrawer: MatDrawer): void {
    this.selectedProduct = product;
    cartDrawer.close();
    detailDrawer.open();
  }

  deleteProduct(id: string, detailDrawer?: MatDrawer): void {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
      this.productService.deleteProduct(id).subscribe({
        next: () => {
          if (this.selectedProduct?.id === id) {
            this.selectedProduct = null;
            detailDrawer?.close();
          }
          this.loadProducts();
        },
        error: (err) => console.error('Error al eliminar', err)
      });
    }
  }

  getCategoryIcon(category: string): string {
    const cat = (category || '').toLowerCase();
    if (cat.includes('electr') || cat.includes('comp') || cat.includes('tecn')) return 'devices';
    if (cat.includes('hogar') || cat.includes('muebl')) return 'chair';
    if (cat.includes('ropa') || cat.includes('indum')) return 'checkroom';
    if (cat.includes('audio') || cat.includes('músic')) return 'headphones';
    return 'inventory_2';
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product);
  }

  removeFromCart(id: string): void {
    this.cartService.removeFromCart(id);
  }

  updateQuantity(id: string, delta: number): void {
    this.cartService.updateQuantity(id, delta);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }

  checkout(): void {
    alert('¡Gracias por tu compra! Tu pedido fue procesado con éxito (Simulación de Pago).');
    this.clearCart();
  }

  get cartTotalCount(): number {
    return this.cartService.getTotalItemsCount();
  }

  get cartTotalPrice(): number {
    return this.cartService.getTotalPrice();
  }
}