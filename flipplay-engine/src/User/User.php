<?php

declare(strict_types=1);

namespace FlipPlay\User;

use FlipPlay\Library\Library;
use FlipPlay\Media\Media;

class User
{
    private Library $collection;

    public function __construct(
        private int $id,
        private string $name
    ) {
        $this->collection = new Library('Koleksi ' . $name);
    }

    public function getId(): int
    {
        return $this->id;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function addToCollection(Media $media): void
    {
        $this->collection->add($media);
    }

    public function getCollection(): Library
    {
        return $this->collection;
    }
}
