<?php

declare(strict_types=1);

namespace FlipPlay\Media;

final class Manga extends Media
{
    public function __construct(
        int $id,
        string $title,
        string $genre,
        int $year,
        float $rating,
        private int $chapters,
        private string $author,
        private string $status
    ) {
        parent::__construct($id, $title, $genre, $year, $rating);
    }

    public function getType(): string
    {
        return 'Manga';
    }

    public function getDetails(): string
    {
        return sprintf(
            '%d chapter - %s - %s',
            $this->chapters,
            $this->author,
            $this->status
        );
    }

    public function getChapters(): int
    {
        return $this->chapters;
    }

    public function getAuthor(): string
    {
        return $this->author;
    }

    public function getStatus(): string
    {
        return $this->status;
    }
}
