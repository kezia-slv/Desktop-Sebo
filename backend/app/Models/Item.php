<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Item extends Model
{
    protected $fillable = [
        'titulo', 'descricao', 'condicao', 'preco', 
        'estoque', 'autor_id', 'categoria_id', 'genero_id'
    ];

    public function autor(): BelongsTo
    {
        return $this->belongsTo(Autor::class);
    }

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(Categoria::class);
    }

    public function genero(): BelongsTo
    {
        return $this->belongsTo(Genero::class);
    }

    // Scopes for filtering
    public function scopeCondicao($query, $condicao)
    {
        if ($condicao) {
            return $query->where('condicao', $condicao);
        }
        return $query;
    }

    public function scopePrecoMin($query, $price)
    {
        if ($price) {
            return $query->where('preco', '>=', $price);
        }
        return $query;
    }

    public function scopePrecoMax($query, $price)
    {
        if ($price) {
            return $query->where('preco', '<=', $price);
        }
        return $query;
    }
}
