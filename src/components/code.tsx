// biome-ignore-all lint/nursery/noUnsafeIframeSandbox : youtube / vimeo embeds do not work without allow-scripts + allow-same-origin
// biome-ignore-all lint/suspicious/noNestedPromises : nested promise is used to fetch README.md when readme.md does not exist
/* eslint-disable @eslint-react/dom-no-unsafe-iframe-sandbox */

// dependencies
import { TextButton, Umenu } from 'maxmsp-gui'
import { type JSX, useEffect, useState } from 'react'
import rehype from 'rehype-raw'
import remark from 'remark-gfm'
import Markdown from 'react-markdown'
import { useLocation, useNavigate } from 'react-router'
import { Prism } from 'react-syntax-highlighter'

// src
import { projects } from '../config/code.ts'
import { default as syntax } from '../modules/syntax-highlighter.ts'
import '../scss/projects.scss'

const regex = {
	new_line: /\n$/u,
	programming_language: /language-(?<language>\w+)/u,
}

export default function Code(): JSX.Element {
	const location: string = useLocation().search.slice(6)
	const navigate = useNavigate()
	const pages: string[] = Object.keys(projects)
	const [markdown, setMarkdown] = useState<string>('')

	useEffect((): (() => void) => {
		const ctrl = new AbortController()
		if (pages.includes(location)) {
			if (projects[location]?.github) {
				fetch(`https://raw.githubusercontent.com/${projects[location].github}/master/readme.md`, {
					signal: ctrl.signal,
				})
					.then((res: Response): Promise<string> => {
						if (res.ok) {
							return res.text()
						}
						throw new Error('Readme not found.')
					})
					.then((_markdown: string): void => {
						setMarkdown(_markdown.replace('by Lewis Wolf', ''))
					})
					.catch((): void => {
						if (projects[location]) {
							void fetch(`https://raw.githubusercontent.com/${projects[location].github}/master/README.md`)
								.then((res: Response): Promise<string> => res.text())
								.then((_markdown: string): void => {
									setMarkdown(
										_markdown
											.replace(
												'[![Watch the video](https://i.ytimg.com/vi/HnUc3VTUReo/maxresdefault.jpg)](https://youtu.be/HnUc3VTUReo)',
												'',
											)
											.replace('<div  align="center">', '')
											.replace('</div>', ''),
									)
								})
								.catch()
						}
					})
			}
		} else if (typeof pages[0] === 'string' && pages[0] !== '') {
			void navigate(`/code?view=${pages[0]}`)
		}
		return (): void => {
			ctrl.abort()
		}
	}, [location, navigate, pages])

	// event handlers
	const _onClick = (): void => {
		if (projects[location]?.github) {
			window.open(`https://github.com/${projects[location].github}`, '_blank')
		}
	}
	const _onChange = (i: number): void => {
		if (typeof pages[i] === 'string') {
			void navigate(`/code?view=${pages[i]}`)
		}
	}

	return (
		<>
			<header>
				<Umenu
					ariaLabel='What code project would you like to see?'
					items={pages.map((key: string) => projects[key]?.name ?? '')}
					onChange={_onChange}
					setValue={pages.includes(location) ? pages.indexOf(location) : 0}
					width={255}
				/>
				<TextButton
					ariaLabel='Open this project on GitHub.'
					inactive={!projects[location]?.github}
					onClick={_onClick}
					text='GitHub'
				/>
			</header>
			<main className='code'>
				{projects[location] && Boolean(projects[location].iframe) && (
					<iframe
						allow='autoplay; encrypted-media; fullscreen; picture-in-picture; web-share'
						className={projects[location].className}
						referrerPolicy='strict-origin-when-cross-origin'
						sandbox='allow-presentation allow-same-origin allow-scripts'
						src={projects[location].iframe}
						title={projects[location].name}
					/>
				)}
				{projects[location]?.github && markdown !== '404: Not Found' && (
					<div className='readme'>
						<Markdown
							components={{
								code({ className = '', children }): JSX.Element {
									const match = regex.programming_language.exec(className)
									return match ? (
										<Prism language={match[1]} style={syntax}>
											{typeof children === 'string' ? children.replace(regex.new_line, '') : ''}
										</Prism>
									) : (
										<code className={className}>{children}</code>
									)
								},
							}}
							key={location}
							rehypePlugins={[rehype]}
							remarkPlugins={[remark]}
						>
							{markdown}
						</Markdown>
					</div>
				)}
			</main>
		</>
	)
}
